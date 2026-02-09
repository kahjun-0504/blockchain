'use strict';

const pinataSDK = require('@pinata/sdk');
const { Readable } = require('stream');
require('dotenv').config();

// Initialize Pinata with API Key and Secret from .env
const pinata = new pinataSDK(
    process.env.PINATA_API_KEY, 
    process.env.PINATA_API_SECRET
);

/**
 * Uploads a file buffer to IPFS via Pinata
 * @param {Buffer} fileBuffer - The file data from multer (req.file.buffer)
 * @param {string} fileName - Original name of the file
 * @param {Object} metadata - Custom tags (e.g., { batchId: '123', type: 'VaccineCert' })
 */
const uploadToIPFS = async (fileBuffer, fileName, metadata = {}) => {
    try {
        // Convert buffer to stream
        const stream = new Readable();
        stream.push(fileBuffer);
        stream.push(null); // Indicates end of stream
        
        // The SDK needs the 'path' property on the stream to treat it as a file
        stream.path = fileName; 

        const options = {
            pinataMetadata: {
                name: fileName,
                keyvalues: metadata
            },
            pinataOptions: {
                cidVersion: 0 // Qm... CID format
            }
        };

        const result = await pinata.pinFileToIPFS(stream, options);
        
        console.log(`[IPFS] File pinned successfully. CID: ${result.IpfsHash}`);
        return result.IpfsHash;
        
    } catch (error) {
        console.error('[IPFS] Pinata SDK Error:', error.message);
        throw new Error(`IPFS Upload Failed: ${error.message}`);
    }
};

/**
 * Generates a public gateway link for a CID
 */
const getIPFSUrl = (cid) => {
    if (!cid) return null;
    return `https://gateway.pinata.cloud/ipfs/${cid}`;
};

module.exports = {
    uploadToIPFS,
    getIPFSUrl
};