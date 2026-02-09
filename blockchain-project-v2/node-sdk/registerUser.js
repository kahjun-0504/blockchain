'use strict';

const FabricCAServices = require('fabric-ca-client');
const { Wallet } = require('fabric-network');
const fs = require('fs');
const path = require('path');
const PostgresWalletStore = require('./PostgresWalletStore');

// --- DATABASE CONFIG ---
const dbConfig = {
    user: 'postgres',
    host: 'localhost',
    database: 'fabric_registry',
    password: 'chickensupplychain2025',
    port: 5432,
};

async function main() {
    // 1. Get Arguments: node registerUser.js <OrgID> <AdminID> <UserID> <Role>
    const args = process.argv.slice(2);
    if (args.length < 4) {
        console.log('Usage: node registerUser.js <OrgID> <AdminID> <UserID> <Role>');
        console.log('Example: node registerUser.js Org2 org2Admin Ali farmer');
        process.exit(1);
    }

    const [orgID, adminID, userID, userRole] = args;

    try {
        // 2. Load Connection Profile (CCP)
        const orgLower = orgID.toLowerCase();
        const ccpPath = path.resolve(
            __dirname, '..', 'fabric-samples', 'test-network', 'organizations', 
            'peerOrganizations', `${orgLower}.example.com`, `connection-${orgLower}.json`
        );
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

        // 3. Initialize Postgres Wallet
        const store = new PostgresWalletStore(dbConfig);
        const wallet = new Wallet(store);

        // 4. Check if user already exists
        const userIdentity = await wallet.get(userID);
        if (userIdentity) {
            console.log(`An identity for the user "${userID}" already exists in the wallet`);
            return;
        }

        // 5. Check if Admin exists (Admin must be enrolled first)
        const adminIdentity = await wallet.get(adminID);
        if (!adminIdentity) {
            console.log(`### Error: Admin "${adminID}" not found. Run enrollAdmin.js first.`);
            return;
        }

        // 6. Setup CA Client
        const orgInfo = ccp.organizations[orgID];
        const caName = orgInfo.certificateAuthorities[0];
        const caInfo = ccp.certificateAuthorities[caName];
        const ca = new FabricCAServices(caInfo.url, { trustedRoots: caInfo.tlsCACerts.pem, verify: false }, caInfo.caName);

        // 7. Register the user
        const provider = wallet.getProviderRegistry().getProvider(adminIdentity.type);
        const adminUser = await provider.getUserContext(adminIdentity, adminID);

        const secret = await ca.register({
            affiliation: `${orgLower}.department1`,
            enrollmentID: userID,
            role: 'client',
            attrs: [{ name: 'role', value: userRole, ecert: true }]
        }, adminUser);

        // 8. Enroll the user
        const enrollment = await ca.enroll({
            enrollmentID: userID,
            enrollmentSecret: secret,
            attr_reqs: [{ name: 'role', optional: false }]
        });

        // 9. Store Identity in PostgreSQL
        const x509Identity = {
            credentials: {
                certificate: enrollment.certificate,
                privateKey: enrollment.key.toBytes(),
            },
            mspId: orgInfo.mspid,
            type: 'X.509',
        };

        await wallet.put(userID, x509Identity);
        console.log(`Successfully registered and enrolled user "${userID}" for organization "${orgID}" and imported it into the wallet`);

    } catch (error) {
        console.error(`Failed to register user "${userID}": ${error}`);
        process.exit(1);
    }
}

main();