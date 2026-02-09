'use strict';

const FabricCAServices = require('fabric-ca-client');
const { Wallet } = require('fabric-network'); // CHANGED: Using Wallet (singular)
const fs = require('fs');
const path = require('path');
const PostgresWalletStore = require('./PostgresWalletStore');

// --- DATABASE CONFIGURATION ---
const dbConfig = {
    user: 'postgres',
    host: 'localhost',
    database: 'fabric_registry',
    password: 'chickensupplychain2025', // Your provided password
    port: 5432,
};

// --- ORGS TO ENROLL ---
const orgs = [1, 2, 3, 4, 5, 6];

async function enrollAdmin(orgNum, wallet) {
    try {
        const mspId = `Org${orgNum}MSP`;
        const adminLabel = `org${orgNum}Admin`;
        const orgDomain = `org${orgNum}.example.com`;

        // 1. Construct path to the connection profile
        const ccpPath = path.resolve(
            __dirname,
            '..',
            'fabric-samples',
            'test-network',
            'organizations',
            'peerOrganizations',
            orgDomain,
            `connection-org${orgNum}.json`
        );

        if (!fs.existsSync(ccpPath)) {
            console.warn(`Connection profile not found for Org${orgNum} at ${ccpPath}. Skipping...`);
            return;
        }

        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

        // 2. Setup CA client
        const caInfo = ccp.certificateAuthorities[`ca.${orgDomain}`];
        const ca = new FabricCAServices(
            caInfo.url, 
            { trustedRoots: caInfo.tlsCACerts.pem, verify: false }, 
            caInfo.caName
        );

        // 3. Check if already in DB
        const identity = await wallet.get(adminLabel);
        if (identity) {
            console.log(`- ${adminLabel} already exists in PostgreSQL.`);
            return;
        }

        // 4. Enroll the admin
        const enrollment = await ca.enroll({
            enrollmentID: 'admin',
            enrollmentSecret: 'adminpw',
        });

        const x509Identity = {
            credentials: {
                certificate: enrollment.certificate,
                privateKey: enrollment.key.toBytes(),
            },
            mspId: mspId,
            type: 'X.509',
        };

        // 5. Save to PostgreSQL
        await wallet.put(adminLabel, x509Identity);
        console.log(`Successfully enrolled ${adminLabel}`);

    } catch (error) {
        console.error(`Failed to enroll Org${orgNum}: ${error.message}`);
    }
}

async function main() {
    console.log('--- Starting Master Admin Enrollment to PostgreSQL ---');
    
    try {
        const store = new PostgresWalletStore(dbConfig);
        
        // CHANGED: Initialized synchronously using the Wallet constructor
        const wallet = new Wallet(store); 

        for (const orgNum of orgs) {
            await enrollAdmin(orgNum, wallet);
        }

        console.log('--- All Admin Enrollments Complete ---');
        process.exit(0);
    } catch (error) {
        console.error(`Critical Error: ${error}`);
        process.exit(1);
    }
}

main();