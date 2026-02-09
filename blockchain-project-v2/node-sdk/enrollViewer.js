'use strict';

const { Wallet } = require('fabric-network');
const fs = require('fs');
const path = require('path');
const PostgresWalletStore = require('./PostgresWalletStore');

// --- DATABASE CONFIGURATION (Matches your other scripts) ---
const dbConfig = {
    user: 'postgres',
    host: 'localhost',
    database: 'fabric_registry',
    password: 'chickensupplychain2025',
    port: 5432,
};

const ORG_MSP_ID = 'Org6MSP'; 
const TARGET_ID = 'org6Viewer'; 
const SOURCE_USER = 'User1@org6.example.com';

async function importOrg6Viewer() {
    try {
        console.log(`\n--- Importing Identity for ${TARGET_ID} into PostgreSQL ---`);

        // 1. Define paths to the test network's crypto material
        const userPath = path.resolve(
            __dirname,
            '..',
            'fabric-samples',
            'test-network',
            'organizations',
            'peerOrganizations',
            'org6.example.com',
            'users',
            SOURCE_USER,
            'msp'
        );
        
        const certPath = path.join(userPath, 'signcerts', 'cert.pem');
        const keyDirPath = path.join(userPath, 'keystore');
        
        const privateKeyFileName = fs.readdirSync(keyDirPath).find(f => f.endsWith('_sk'));
        if (!privateKeyFileName) {
            throw new Error(`Private key file not found in ${keyDirPath}`);
        }
        const privateKeyPath = path.join(keyDirPath, privateKeyFileName);

        // 2. Read the certificate and private key
        const certificate = fs.readFileSync(certPath, 'utf8');
        const privateKey = fs.readFileSync(privateKeyPath, 'utf8');

        // 3. Setup PostgreSQL Wallet
        const store = new PostgresWalletStore(dbConfig);
        const wallet = new Wallet(store); 
        
        // 4. Create the Identity Object
        const identity = {
            credentials: {
                certificate: certificate,
                privateKey: privateKey,
            },
            mspId: ORG_MSP_ID,
            type: 'X.509',
        };

        // 5. Save to Database
        // We use put() which will overwrite if it already exists
        await wallet.put(TARGET_ID, identity);
        
        console.log(`\nSUCCESS: Identity ${TARGET_ID} is now stored in PostgreSQL.`);
        console.log(`Tracing queries will now work using this database-backed identity.`);
        
        process.exit(0);
    } catch (error) {
        console.error('\nFATAL ERROR DURING DB IMPORT:');
        console.error(error.message);
        process.exit(1);
    }
}

importOrg6Viewer();