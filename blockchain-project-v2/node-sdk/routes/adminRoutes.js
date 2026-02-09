const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

// Middleware: Strict Admin only
const isAdmin = (req, res, next) => {
    if (req.session?.user?.role === 'admin') return next();
    res.status(403).json({ error: 'Unauthorized: Admin access required' });
};

// Middleware: Any logged-in user
const isAuthenticated = (req, res, next) => {
    if (req.session?.user) return next();
    res.status(401).json({ error: 'Unauthorized: Please log in' });
};

// --- ROUTES ---

// 1. Only Admin can onboard new users
router.post('/onboard-user', isAdmin, adminController.onboardUser);

// 2. Fetching participants
// NOTE: I changed this to 'isAuthenticated' instead of 'isAdmin'.
// Why? Because a Farmer needs to see the list of Slaughterhouses 
// to select one when shipping a batch.
router.get('/participants', isAuthenticated, adminController.getParticipants);

module.exports = router;