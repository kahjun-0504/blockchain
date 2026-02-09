'use strict';

const ipfsService = require('../services/ipfsService');
const fabricService = require('../services/fabricService');

/**
 * IPFS SERVICE: Uploads certificates to Pinata
 */
exports.uploadToIPFS = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, error: 'No file uploaded' });
        }

        const cid = await ipfsService.uploadToIPFS(
            req.file.buffer, 
            req.file.originalname, 
            { uploadedBy: req.session.user.orgId }
        );

        res.json({ success: true, cid: cid });
    } catch (error) {
        console.error('Controller IPFS Error:', error.message);
        res.status(500).json({ success: false, error: error.message });
    }
};

/**
 * HELPER: Standardizes blockchain responses for the Frontend
 */
const handleResponse = (res, promise) => {
    promise
        .then(result => {
            let data;
            try {
                data = result ? JSON.parse(result) : { message: "Ledger updated successfully" };
            } catch (e) {
                data = { message: result };
            }
            res.status(200).json({ success: true, data });
        })
        .catch(error => {
            console.error(`[Controller Error]: ${error.message}`);
            res.status(500).json({ success: false, error: error.message });
        });
};

// =========================================================
// LIST ALL ASSETS
// =========================================================

exports.listChickens = async (req, res) => {
    const { orgId, fabricLabel } = req.session.user;
    
    handleResponse(res, fabricService.queryTransaction(
        orgId, 
        fabricLabel, 
        'queryAllAssets', 
        [] 
    ));
};

// =========================================================
// STAGE 1: FARMER (Org2)
// =========================================================

exports.harvestChicken = async (req, res) => {
    const { batchId, farmerName, enterpriseName, origin, harvestDate, growingDays, vaccineCertCID } = req.body;
    const { orgId, fabricLabel } = req.session.user;
    
    handleResponse(res, fabricService.invokeTransaction(
        orgId, 
        fabricLabel, 
        'harvestChicken', 
        [batchId, farmerName, enterpriseName, origin, harvestDate, growingDays, vaccineCertCID || ""]
    ));
};

// =========================================================
// UNIVERSAL HANDOVER: INITIATE
// =========================================================

exports.initiateHandover = async (req, res) => {
    // We pass the target details here, but the ledger records who initiated it
    const { batchId, targetOrgMSP, targetOwnerName } = req.body;
    const { orgId, fabricLabel } = req.session.user;

    handleResponse(res, fabricService.invokeTransaction(
        orgId, 
        fabricLabel, 
        'initiateHandover', 
        [batchId, targetOrgMSP, targetOwnerName]
    ));
};

// =========================================================
// STAGE 2-4: RECEIVE ACTIONS (FIXED FOR PROVENANCE)
// =========================================================

/**
 * AMENDED: All receive functions now pull 'enterpriseName' from 
 * the session to update the ledger's display identity.
 */

exports.receiveAtSlaughterhouse = async (req, res) => {
    const { batchId } = req.body;
    const { orgId, fabricLabel, enterpriseName } = req.session.user;
    
    handleResponse(res, fabricService.invokeTransaction(
        orgId, 
        fabricLabel, 
        'slaughterhouseReceiveChicken', 
        [batchId, enterpriseName]
    ));
};

exports.receiveAtDistributor = async (req, res) => {
    const { batchId } = req.body;
    const { orgId, fabricLabel, enterpriseName } = req.session.user;
    
    handleResponse(res, fabricService.invokeTransaction(
        orgId, 
        fabricLabel, 
        'distributorReceiveChicken', 
        [batchId, enterpriseName]
    ));
};

exports.receiveAtProducer = async (req, res) => {
    const { batchId } = req.body;
    const { orgId, fabricLabel, enterpriseName } = req.session.user;
    
    handleResponse(res, fabricService.invokeTransaction(
        orgId, 
        fabricLabel, 
        'producerReceiveChicken', 
        [batchId, enterpriseName]
    ));
};

// =========================================================
// STAGE 2: SLAUGHTERHOUSE (Org3) - PROCESSING
// =========================================================

exports.recordSlaughter = async (req, res) => {
    const { batchId, slaughterDetails, manualSlaughterDate, halalSlaughterCertCID } = req.body;
    const { orgId, fabricLabel } = req.session.user;
    
    handleResponse(res, fabricService.invokeTransaction(
        orgId, 
        fabricLabel, 
        'recordSlaughterEvent', 
        [batchId, slaughterDetails, manualSlaughterDate, halalSlaughterCertCID || ""]
    ));
};

// =========================================================
// STAGE 4: PRODUCER (Org5) - PROCESSING & PACKAGING
// =========================================================

exports.transformProduct = async (req, res) => {
    const { 
        oldBatchId, 
        newBatchId, 
        newProductType, 
        productName, 
        enterpriseName, 
        productDescription, 
        productWeight, 
        halalProducerCertCID 
    } = req.body;
    const { orgId, fabricLabel } = req.session.user;
    
    handleResponse(res, fabricService.invokeTransaction(
        orgId, 
        fabricLabel, 
        'TransformToProduct', 
        [oldBatchId, newBatchId, newProductType, productName, enterpriseName, productDescription, productWeight, halalProducerCertCID || ""]
    ));
};

exports.packageAndDispatch = async (req, res) => {
    const { batchId, packagingDetails } = req.body;
    const { orgId, fabricLabel } = req.session.user;
    handleResponse(res, fabricService.invokeTransaction(
        orgId, 
        fabricLabel, 
        'producerPackagingAndDispatch', 
        [batchId, packagingDetails]
    ));
};

// =========================================================
// STAGE 5: TRACEABILITY & AUDIT
// =========================================================

async function getFullProductTrace(orgId, fabricLabel, productID) {
    let fullTrace = [];
    let currentID = productID;

    while (currentID) {
        try {
            const rawState = await fabricService.queryTransaction(orgId, fabricLabel, 'readProduct', [currentID]);
            const productState = JSON.parse(rawState);
            const rawHistory = await fabricService.queryTransaction(orgId, fabricLabel, 'queryHistoryByKey', [currentID]);
            const historyForCurrentID = JSON.parse(rawHistory);
            
            fullTrace = historyForCurrentID.concat(fullTrace);
            currentID = productState.transformedFromID; 

            if (!currentID || currentID === "") break; 
        } catch (error) {
            break; 
        }
    }
    return fullTrace;
}

exports.traceProduct = async (req, res) => {
    const batchId = req.body.batchId || req.query.batchId;
    if (!batchId) return res.status(400).json({ success: false, error: "Missing Batch ID" });

    // Using Org6 as the designated auditor/viewer
    const VIEW_ORG = 'Org6';
    const VIEW_LABEL = 'org6Viewer';

    try {
        const trace = await getFullProductTrace(VIEW_ORG, VIEW_LABEL, batchId);
        if (!trace || trace.length === 0) {
            return res.status(404).json({ success: false, error: "No history found for this ID" });
        }
        res.status(200).json({ success: true, data: trace });
    } catch (error) {
        console.error(`[Trace Error]: ${error.message}`);
        res.status(500).json({ success: false, error: "Internal ledger error" });
    }
};

// =========================================================
// STAGE 6: ADMIN (Org1)
// =========================================================

exports.correctAsset = async (req, res) => {
    const { batchId, field, newValue, reason } = req.body;
    const { orgId, fabricLabel } = req.session.user;
    handleResponse(res, fabricService.invokeTransaction(orgId, fabricLabel, 'correctAssetError', [batchId, field, newValue, reason]));
};