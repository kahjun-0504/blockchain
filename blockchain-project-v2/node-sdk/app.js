'use strict';

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const session = require('express-session');
const pool = require('./db'); 
const chickenRoutes = require('./routes/chickenRoutes');
const adminRoutes = require('./routes/adminRoutes'); // Imported for Onboarding
require('dotenv').config();

const app = express();

// --- 1. MIDDLEWARES & CORS ---
app.use(cors({
    origin: true, // In production, replace with your specific domain
    credentials: true 
}));

app.use(bodyParser.json());

app.use(session({
    secret: 'chicken-supply-chain-secret-2025',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false, // Set to true if using HTTPS in production
        httpOnly: true, 
        maxAge: 24 * 60 * 60 * 1000 // 24 Hours
    }
}));

// --- 2. AUTHENTICATION & SESSION ROUTES ---

/**
 * GET /api/me
 * Allows the Frontend to check if a session is still active
 * on page refresh.
 */
app.get('/api/me', (req, res) => {
    if (req.session && req.session.user) {
        return res.json({ loggedIn: true, user: req.session.user });
    }
    res.json({ loggedIn: false });
});

/**
 * POST /api/login
 * Standard plaintext login logic - Updated to include enterprise_name
 */
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        // Fetch user and include the newly added enterprise_name column
        const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
        
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'User not found' });
        }
        
        const user = result.rows[0];
        
        // Plaintext comparison as requested
        if (password !== user.password_hash) { 
            return res.status(401).json({ error: 'Incorrect password' });
        }

        // --- STORE UPDATED USER DETAILS IN SESSION ---
        req.session.user = {
            username: user.username,
            role: user.role,
            fabricLabel: user.fabric_label,
            orgId: user.org_id,
            enterpriseName: user.enterprise_name // Added: Crucial for auto-filling blockchain forms
        };

        console.log(`[Login Success] User: ${user.username} | Org: ${user.org_id} | Business: ${user.enterprise_name}`);
        
        res.json({ 
            message: 'Login successful', 
            user: user.username, 
            role: user.role,
            org_id: user.org_id,
            enterpriseName: user.enterprise_name
        });
    } catch (err) {
        console.error('Login Error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * POST /api/logout
 */
app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) return res.status(500).json({ error: 'Logout failed' });
        res.clearCookie('connect.sid');
        res.json({ message: 'Logged out successfully' });
    });
});

// --- 3. BUSINESS LOGIC & ADMIN ROUTES ---

/**
 * Admin Routes: Handle User Onboarding (Blockchain + DB)
 * Mounted at /api/admin
 */
app.use('/api/admin', adminRoutes);

/**
 * Chicken Routes: Handle Handshakes, Traceability, and IPFS
 * Mounted at /api/chicken
 */
app.use('/api/chicken', chickenRoutes);

// --- 4. HEALTH CHECK ---
app.get('/', (req, res) => {
    res.status(200).send('ChickChain Hyperledger API is Online');
});

// --- 5. START SERVER ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`\n==============================================`);
    console.log(`ChickChain Server running on http://localhost:${PORT}`);
    console.log(`Admin Onboarding: Enabled at /api/admin`);
    console.log(`Supply Chain Logic: Enabled at /api/chicken`);
    console.log(`==============================================\n`);
});