const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticateToken, isFarmer } = require('../middleware/auth');

// Validation rules
const farmValidation = [
    body('farm_name').trim().notEmpty().withMessage('Farm name is required'),
    body('farm_size').isFloat({ min: 0.1 }).withMessage('Farm size must be greater than 0'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('farming_type').isIn(['organic', 'conventional', 'mixed']).withMessage('Invalid farming type')
];

// @route   POST /api/farms
// @desc    Create new farm
// @access  Private (Farmers only)
router.post('/', authenticateToken, isFarmer, farmValidation, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const { farm_name, farm_size, location, latitude, longitude, description, farming_type } = req.body;

        const [result] = await db.query(
            `INSERT INTO farms (user_id, farm_name, farm_size, location, latitude, longitude, description, farming_type) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [req.user.user_id, farm_name, farm_size, location, latitude || null, longitude || null, description || null, farming_type]
        );

        const [newFarm] = await db.query(
            'SELECT * FROM farms WHERE farm_id = ?',
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Farm created successfully',
            data: newFarm[0]
        });

    } catch (error) {
        console.error('Farm creation error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error creating farm'
        });
    }
});

// @route   GET /api/farms
// @desc    Get all farms for logged-in farmer
// @access  Private (Farmers only)
router.get('/', authenticateToken, isFarmer, async (req, res) => {
    try {
        const [farms] = await db.query(
            'SELECT * FROM farms WHERE user_id = ? ORDER BY created_at DESC',
            [req.user.user_id]
        );

        res.status(200).json({
            success: true,
            count: farms.length,
            data: farms
        });

    } catch (error) {
        console.error('Farms fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching farms'
        });
    }
});

// @route   GET /api/farms/:id
// @desc    Get single farm by ID
// @access  Private (Farmers only)
router.get('/:id', authenticateToken, isFarmer, async (req, res) => {
    try {
        const [farms] = await db.query(
            'SELECT * FROM farms WHERE farm_id = ? AND user_id = ?',
            [req.params.id, req.user.user_id]
        );

        if (farms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Farm not found'
            });
        }

        // Get associated crops
        const [crops] = await db.query(
            'SELECT * FROM crops WHERE farm_id = ? ORDER BY planting_date DESC',
            [req.params.id]
        );

        // Get farm statistics
        const [stats] = await db.query(
            `SELECT 
                COUNT(*) as total_crops,
                SUM(CASE WHEN status = 'harvested' THEN 1 ELSE 0 END) as harvested_crops,
                SUM(CASE WHEN status = 'growing' THEN 1 ELSE 0 END) as growing_crops,
                SUM(area_planted) as total_area_planted
             FROM crops WHERE farm_id = ?`,
            [req.params.id]
        );

        res.status(200).json({
            success: true,
            data: {
                farm: farms[0],
                crops: crops,
                statistics: stats[0]
            }
        });

    } catch (error) {
        console.error('Farm fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching farm'
        });
    }
});

// @route   PUT /api/farms/:id
// @desc    Update farm
// @access  Private (Farmers only)
router.put('/:id', authenticateToken, isFarmer, farmValidation, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        // Check if farm exists and belongs to user
        const [farms] = await db.query(
            'SELECT * FROM farms WHERE farm_id = ? AND user_id = ?',
            [req.params.id, req.user.user_id]
        );

        if (farms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Farm not found'
            });
        }

        const { farm_name, farm_size, location, latitude, longitude, description, farming_type } = req.body;

        await db.query(
            `UPDATE farms 
             SET farm_name = ?, farm_size = ?, location = ?, latitude = ?, longitude = ?, description = ?, farming_type = ?
             WHERE farm_id = ?`,
            [farm_name, farm_size, location, latitude || null, longitude || null, description || null, farming_type, req.params.id]
        );

        const [updatedFarm] = await db.query(
            'SELECT * FROM farms WHERE farm_id = ?',
            [req.params.id]
        );

        res.status(200).json({
            success: true,
            message: 'Farm updated successfully',
            data: updatedFarm[0]
        });

    } catch (error) {
        console.error('Farm update error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating farm'
        });
    }
});

// @route   DELETE /api/farms/:id
// @desc    Delete farm
// @access  Private (Farmers only)
router.delete('/:id', authenticateToken, isFarmer, async (req, res) => {
    try {
        // Check if farm exists and belongs to user
        const [farms] = await db.query(
            'SELECT * FROM farms WHERE farm_id = ? AND user_id = ?',
            [req.params.id, req.user.user_id]
        );

        if (farms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Farm not found'
            });
        }

        await db.query(
            'DELETE FROM farms WHERE farm_id = ?',
            [req.params.id]
        );

        res.status(200).json({
            success: true,
            message: 'Farm deleted successfully'
        });

    } catch (error) {
        console.error('Farm deletion error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error deleting farm'
        });
    }
});

module.exports = router;
