const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticateToken, isFarmer } = require('../middleware/auth');

// Validation rules
const cropValidation = [
    body('farm_id').isInt().withMessage('Valid farm ID is required'),
    body('crop_name').trim().notEmpty().withMessage('Crop name is required'),
    body('planting_date').isDate().withMessage('Valid planting date is required'),
    body('area_planted').isFloat({ min: 0.01 }).withMessage('Area planted must be greater than 0'),
    body('status').optional().isIn(['planted', 'growing', 'harvested', 'failed']).withMessage('Invalid status')
];

// @route   POST /api/crops
// @desc    Create new crop record
// @access  Private (Farmers only)
router.post('/', authenticateToken, isFarmer, cropValidation, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const { farm_id, crop_name, crop_variety, planting_date, expected_harvest_date, 
                area_planted, quantity_planted, status, notes } = req.body;

        // Verify farm belongs to user
        const [farms] = await db.query(
            'SELECT * FROM farms WHERE farm_id = ? AND user_id = ?',
            [farm_id, req.user.user_id]
        );

        if (farms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Farm not found or does not belong to you'
            });
        }

        const [result] = await db.query(
            `INSERT INTO crops (farm_id, crop_name, crop_variety, planting_date, expected_harvest_date, 
                               area_planted, quantity_planted, status, notes) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [farm_id, crop_name, crop_variety || null, planting_date, expected_harvest_date || null, 
             area_planted, quantity_planted || null, status || 'planted', notes || null]
        );

        const [newCrop] = await db.query(
            'SELECT * FROM crops WHERE crop_id = ?',
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Crop record created successfully',
            data: newCrop[0]
        });

    } catch (error) {
        console.error('Crop creation error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error creating crop record'
        });
    }
});

// @route   GET /api/crops
// @desc    Get all crops for logged-in farmer
// @access  Private (Farmers only)
router.get('/', authenticateToken, isFarmer, async (req, res) => {
    try {
        const { status, farm_id } = req.query;
        let query = `
            SELECT c.*, f.farm_name 
            FROM crops c
            JOIN farms f ON c.farm_id = f.farm_id
            WHERE f.user_id = ?
        `;
        const params = [req.user.user_id];

        if (status) {
            query += ' AND c.status = ?';
            params.push(status);
        }

        if (farm_id) {
            query += ' AND c.farm_id = ?';
            params.push(farm_id);
        }

        query += ' ORDER BY c.planting_date DESC';

        const [crops] = await db.query(query, params);

        res.status(200).json({
            success: true,
            count: crops.length,
            data: crops
        });

    } catch (error) {
        console.error('Crops fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching crops'
        });
    }
});

// @route   GET /api/crops/:id
// @desc    Get single crop by ID
// @access  Private (Farmers only)
router.get('/:id', authenticateToken, isFarmer, async (req, res) => {
    try {
        const [crops] = await db.query(
            `SELECT c.*, f.farm_name, f.location as farm_location
             FROM crops c
             JOIN farms f ON c.farm_id = f.farm_id
             WHERE c.crop_id = ? AND f.user_id = ?`,
            [req.params.id, req.user.user_id]
        );

        if (crops.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Crop record not found'
            });
        }

        res.status(200).json({
            success: true,
            data: crops[0]
        });

    } catch (error) {
        console.error('Crop fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching crop'
        });
    }
});

// @route   PUT /api/crops/:id
// @desc    Update crop record
// @access  Private (Farmers only)
router.put('/:id', authenticateToken, isFarmer, async (req, res) => {
    try {
        // Verify crop belongs to user's farm
        const [crops] = await db.query(
            `SELECT c.* FROM crops c
             JOIN farms f ON c.farm_id = f.farm_id
             WHERE c.crop_id = ? AND f.user_id = ?`,
            [req.params.id, req.user.user_id]
        );

        if (crops.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Crop record not found'
            });
        }

        const { crop_name, crop_variety, planting_date, expected_harvest_date, actual_harvest_date,
                area_planted, quantity_planted, quantity_harvested, status, notes } = req.body;

        await db.query(
            `UPDATE crops 
             SET crop_name = ?, crop_variety = ?, planting_date = ?, expected_harvest_date = ?, 
                 actual_harvest_date = ?, area_planted = ?, quantity_planted = ?, 
                 quantity_harvested = ?, status = ?, notes = ?
             WHERE crop_id = ?`,
            [crop_name, crop_variety || null, planting_date, expected_harvest_date || null, 
             actual_harvest_date || null, area_planted, quantity_planted || null, 
             quantity_harvested || null, status, notes || null, req.params.id]
        );

        const [updatedCrop] = await db.query(
            'SELECT * FROM crops WHERE crop_id = ?',
            [req.params.id]
        );

        res.status(200).json({
            success: true,
            message: 'Crop record updated successfully',
            data: updatedCrop[0]
        });

    } catch (error) {
        console.error('Crop update error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating crop record'
        });
    }
});

// @route   DELETE /api/crops/:id
// @desc    Delete crop record
// @access  Private (Farmers only)
router.delete('/:id', authenticateToken, isFarmer, async (req, res) => {
    try {
        // Verify crop belongs to user's farm
        const [crops] = await db.query(
            `SELECT c.* FROM crops c
             JOIN farms f ON c.farm_id = f.farm_id
             WHERE c.crop_id = ? AND f.user_id = ?`,
            [req.params.id, req.user.user_id]
        );

        if (crops.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Crop record not found'
            });
        }

        await db.query(
            'DELETE FROM crops WHERE crop_id = ?',
            [req.params.id]
        );

        res.status(200).json({
            success: true,
            message: 'Crop record deleted successfully'
        });

    } catch (error) {
        console.error('Crop deletion error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error deleting crop record'
        });
    }
});

// @route   GET /api/crops/stats/summary
// @desc    Get crop statistics summary
// @access  Private (Farmers only)
router.get('/stats/summary', authenticateToken, isFarmer, async (req, res) => {
    try {
        const [stats] = await db.query(
            `SELECT 
                COUNT(*) as total_crops,
                SUM(CASE WHEN status = 'planted' THEN 1 ELSE 0 END) as planted_crops,
                SUM(CASE WHEN status = 'growing' THEN 1 ELSE 0 END) as growing_crops,
                SUM(CASE WHEN status = 'harvested' THEN 1 ELSE 0 END) as harvested_crops,
                SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_crops,
                SUM(area_planted) as total_area,
                SUM(quantity_harvested) as total_harvest
             FROM crops c
             JOIN farms f ON c.farm_id = f.farm_id
             WHERE f.user_id = ?`,
            [req.user.user_id]
        );

        res.status(200).json({
            success: true,
            data: stats[0]
        });

    } catch (error) {
        console.error('Stats fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching statistics'
        });
    }
});

module.exports = router;
