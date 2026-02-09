'use strict';

const { Gateway, Wallet } = require('fabric-network');
const FabricCAServices = require('fabric-ca-client'); // ADD THIS
const path = require('path');
const fs = require('fs');
const PostgresWalletStore = require('../PostgresWalletStore');

// --- CONSTANTS ---
const CHANNEL_NAME = 'mychannel';
const CHAINCODE_NAME = 'test01'; 
const CONTRACT_INSTANCE_NAME = 'ChickenLedgerContract'; 

const dbConfig = {
    user: 'postgres',
    host: 'localhost',
    database: 'fabric_registry',
    password: 'chickensupplychain2025',
    port: 5432,
};

// --- WALLET & CCP HELPERS ---

async function getWallet() {
    const store = new PostgresWalletStore(dbConfig);
    return new Wallet(store);
}

function loadCCP(orgID) {
    const orgLower = orgID.toLowerCase();
    const ccpPath = path.resolve(
        __dirname, '..', '..', 'fabric-samples', 'test-network', 'organizations',
        'peerOrganizations', `${orgLower}.example.com`, `connection-${orgLower}.json`
    );

    if (!fs.existsSync(ccpPath)) {
        throw new Error(`Connection profile not found for ${orgID} at ${ccpPath}`);
    }
    return JSON.parse(fs.readFileSync(ccpPath, 'utf8'));
}

// =========================================================
// NEW: IDENTITY MANAGEMENT (REGISTER & ENROLL)
// =========================================================

async function registerAndEnrollUser({ caOrg, enrollmentID, role, adminLabel }) {
    try {
        const ccp = loadCCP(caOrg);
        const wallet = await getWallet();

        // 1. Check if user already exists in Postgres Wallet
        const userIdentity = await wallet.get(enrollmentID);
        if (userIdentity) {
            console.log(`An identity for the user "${enrollmentID}" already exists in the wallet`);
            return;
        }

        // 2. Get the Admin identity to authorize the registration
        const adminIdentity = await wallet.get(adminLabel);
        if (!adminIdentity) {
            throw new Error(`Admin identity "${adminLabel}" not found. Run CLI bootstrap first.`);
        }

        // 3. Setup CA connection
        const caInfo = ccp.certificateAuthorities[`ca.${caOrg.toLowerCase()}.example.com`];
        const ca = new FabricCAServices(caInfo.url, { trustedRoots: caInfo.tlsCACerts.pem, verify: false }, caInfo.caName);

        // 4. Register the user
        const provider = wallet.getProviderRegistry().getProvider(adminIdentity.type);
        const adminUser = await provider.getUserContext(adminIdentity, adminLabel);

        const secret = await ca.register({
            affiliation: `${caOrg.toLowerCase()}.department1`,
            enrollmentID: enrollmentID,
            role: 'client'
        }, adminUser);

        // 5. Enroll the user (Generate actual certificates)
        const enrollment = await ca.enroll({
            enrollmentID: enrollmentID,
            enrollmentSecret: secret
        });

        // 6. Save to Postgres Wallet
        const x509Identity = {
            credentials: {
                certificate: enrollment.certificate,
                privateKey: enrollment.key.toBytes(),
            },
            mspId: `${caOrg}MSP`,
            type: 'X.509',
        };

        await wallet.put(enrollmentID, x509Identity);
        console.log(`Successfully registered and enrolled user "${enrollmentID}" and imported it into the wallet`);
        
    } catch (error) {
        console.error(`Failed to register user "${enrollmentID}": ${error}`);
        throw error;
    }
}

// --- EXISTING CONTRACT LOGIC ---

async function getContract(orgID, userID) {
    const ccp = loadCCP(orgID);
    const wallet = await getWallet();

    const identity = await wallet.get(userID);
    if (!identity) {
        throw new Error(`Identity "${userID}" not found. Please register/enroll first.`);
    }

    const gateway = new Gateway();
    
    await gateway.connect(ccp, {
        wallet,
        identity: userID,
        discovery: { enabled: true, asLocalhost: true }
    });

    const network = await gateway.getNetwork(CHANNEL_NAME);
    return { 
        contract: network.getContract(CHAINCODE_NAME, CONTRACT_INSTANCE_NAME), 
        gateway 
    };
}

async function invokeTransaction(orgID, userCert, func, args = []) {
    const { contract, gateway } = await getContract(orgID, userCert); 
    try {
        const stringArgs = args.map(arg => String(arg));
        const result = await contract.submitTransaction(func, ...stringArgs);
        return result.length > 0 ? result.toString() : JSON.stringify({ success: true });
    } finally {
        gateway.disconnect();
    }
}

async function queryTransaction(orgID, userCert, func, args = []) {
    const { contract, gateway } = await getContract(orgID, userCert);
    try {
        const stringArgs = args.map(arg => String(arg));
        const result = await contract.evaluateTransaction(func, ...stringArgs);
        return result.toString();
    } finally {
        gateway.disconnect();
    }
}

module.exports = {
    invokeTransaction,
    queryTransaction,
    registerAndEnrollUser // EXPORT THIS
};