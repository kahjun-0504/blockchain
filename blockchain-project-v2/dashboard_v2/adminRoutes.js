const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

// Ensure only logged-in Admins can onboard others
const isAdmin = (req, res, next) => {
    if (req.session?.user?.role === 'admin') return next();
    res.status(403).json({ error: 'Unauthorized: Admin access required' });
};

// Middleware to ensure session exists
const isAuthenticated = (req, res, next) => {
    if (req.session && req.session.user) {
        return next();
    }
    res.status(401).json({ error: 'Access Denied: Please log in first.' });
};

router.post('/onboard-user', isAdmin, adminController.onboardUser);

/**
 * GET /api/admin/participants
 * Used by the UI to resolve technical usernames to professional Enterprise Names.
 */
router.get('/participants', isAuthenticated, adminController.getParticipants);

module.exports = router;