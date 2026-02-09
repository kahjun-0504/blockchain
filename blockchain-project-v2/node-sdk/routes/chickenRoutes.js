'use strict';

const express = require('express');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() }); // Memory storage for Pinata buffer
const router = express.Router();
const chickenController = require('../controllers/chickenController');

// Middleware to ensure session exists
const isAuthenticated = (req, res, next) => {
    if (req.session && req.session.user) {
        return next();
    }
    res.status(401).json({ error: 'Access Denied: Please log in first.' });
};

// --- IPFS UPLOAD ROUTE ---
router.post('/ipfs/upload', isAuthenticated, upload.single('file'), chickenController.uploadToIPFS);

// --- BUSINESS LOGIC: DASHBOARD & DISCOVERY ---
/**
 * GET /api/chicken/list
 * This route is essential for the dashboard to show "Action Required" 
 * and "Current Inventory" automatically.
 */
router.get('/list', isAuthenticated, chickenController.listChickens);

// --- STAGE 1: FARMER ---
router.post('/register', isAuthenticated, chickenController.harvestChicken);

// --- THE HANDSHAKE SYSTEM ---

// STEP 1: Universal Initiation (The Sender calls this)
router.post('/transfer/initiate', isAuthenticated, chickenController.initiateHandover);

// STEP 2: Acceptance (The Receiver calls this)
router.post('/receive/slaughterhouse', isAuthenticated, chickenController.receiveAtSlaughterhouse);
router.post('/receive/distributor', isAuthenticated, chickenController.receiveAtDistributor);
router.post('/receive/producer', isAuthenticated, chickenController.receiveAtProducer);

// --- STAGE 2: SLAUGHTERHOUSE ---
router.post('/record/slaughter', isAuthenticated, chickenController.recordSlaughter);

// --- STAGE 4: PRODUCER ---
router.post('/transform', isAuthenticated, chickenController.transformProduct);
router.post('/package/dispatch', isAuthenticated, chickenController.packageAndDispatch);

// --- PUBLIC / AUDIT ---
// Note: isAuthenticated is usually removed here so consumers can scan a QR code without logging in
router.post('/trace', chickenController.traceProduct);

// --- ADMIN (Org1) ---
router.post('/correct', isAuthenticated, chickenController.correctAsset);

module.exports = router;