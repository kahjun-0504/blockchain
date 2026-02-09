'use strict';

const pool = require('../db');
const fabricService = require('../services/fabricService');

/**
 * Fetches all participants from the database for UI identity mapping and admin overview.
 */
exports.getParticipants = async (req, res) => {
    try {
        const result = await pool.query('SELECT username, enterprise_name, role, org_id FROM users ORDER BY enterprise_name ASC');
        res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error fetching participants:', error);
        res.status(500).json({ success: false, error: 'Database error' });
    }
};

/**
 * Registers a new user in Fabric and the local registry.
 */
exports.onboardUser = async (req, res) => {
    const { username, password, role, enterpriseName, orgId, adminLabel } = req.body;

    try {
        // 1. Enroll with Fabric CA
        await fabricService.registerAndEnrollUser({
            caOrg: orgId,
            enrollmentID: username,
            role: 'client',
            adminLabel: adminLabel
        });

        // 2. Save to local database for login and identity resolution
        // Note: fabric_label is the username used for certificate retrieval
        await pool.query(
            'INSERT INTO users (username, password_hash, role, enterprise_name, fabric_label, org_id) VALUES ($1, $2, $3, $4, $5, $6)',
            [username, password, role, enterpriseName, username, orgId]
        );

        res.status(200).json({ success: true, message: `Successfully onboarded ${enterpriseName} as ${role}` });
    } catch (error) {
        console.error('Onboarding Error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};