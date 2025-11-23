const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticateToken, isFarmer } = require('../middleware/auth');

// Validation rules
const productValidation = [
    body('product_name').trim().notEmpty().withMessage('Product name is required'),
    body('category').isIn(['vegetables', 'fruits', 'grains', 'dairy', 'poultry', 'livestock', 'other']).withMessage('Invalid category'),
    body('price_per_unit').isFloat({ min: 0.01 }).withMessage('Price must be greater than 0'),
    body('unit_type').isIn(['kg', 'ton', 'piece', 'bunch', 'crate', 'bag']).withMessage('Invalid unit type'),
    body('available_quantity').isFloat({ min: 0 }).withMessage('Quantity must be 0 or greater')
];

// @route   POST /api/products
// @desc    Create new product listing
// @access  Private (Farmers only)
router.post('/', authenticateToken, isFarmer, productValidation, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const { farm_id, product_name, category, description, price_per_unit, unit_type, 
                available_quantity, minimum_order, product_image, is_organic } = req.body;

        // Verify farm belongs to user if farm_id is provided
        if (farm_id) {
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
        }

        const [result] = await db.query(
            `INSERT INTO products (user_id, farm_id, product_name, category, description, 
                                   price_per_unit, unit_type, available_quantity, minimum_order, 
                                   product_image, is_organic) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [req.user.user_id, farm_id || null, product_name, category, description || null, 
             price_per_unit, unit_type, available_quantity, minimum_order || 1, 
             product_image || 'default-product.png', is_organic || false]
        );

        const [newProduct] = await db.query(
            'SELECT * FROM products WHERE product_id = ?',
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Product listed successfully',
            data: newProduct[0]
        });

    } catch (error) {
        console.error('Product creation error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error creating product'
        });
    }
});

// @route   GET /api/products
// @desc    Get all products (marketplace) with filters
// @access  Public
router.get('/', async (req, res) => {
    try {
        const { category, search, min_price, max_price, is_organic, farmer_id } = req.query;
        
        let query = `
            SELECT p.*, u.full_name as farmer_name, u.location as farmer_location, 
                   f.farm_name, COALESCE(AVG(r.rating), 0) as avg_rating, 
                   COUNT(r.review_id) as review_count
            FROM products p
            JOIN users u ON p.user_id = u.user_id
            LEFT JOIN farms f ON p.farm_id = f.farm_id
            LEFT JOIN reviews r ON p.product_id = r.product_id
            WHERE p.is_available = TRUE
        `;
        const params = [];

        if (category) {
            query += ' AND p.category = ?';
            params.push(category);
        }

        if (search) {
            query += ' AND (p.product_name LIKE ? OR p.description LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }

        if (min_price) {
            query += ' AND p.price_per_unit >= ?';
            params.push(parseFloat(min_price));
        }

        if (max_price) {
            query += ' AND p.price_per_unit <= ?';
            params.push(parseFloat(max_price));
        }

        if (is_organic) {
            query += ' AND p.is_organic = ?';
            params.push(is_organic === 'true');
        }

        if (farmer_id) {
            query += ' AND p.user_id = ?';
            params.push(farmer_id);
        }

        query += ' GROUP BY p.product_id ORDER BY p.created_at DESC';

        const [products] = await db.query(query, params);

        res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });

    } catch (error) {
        console.error('Products fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching products'
        });
    }
});

// @route   GET /api/products/my-products
// @desc    Get all products for logged-in farmer
// @access  Private (Farmers only)
router.get('/my-products', authenticateToken, isFarmer, async (req, res) => {
    try {
        const [products] = await db.query(
            `SELECT p.*, f.farm_name, COUNT(o.order_id) as total_orders
             FROM products p
             LEFT JOIN farms f ON p.farm_id = f.farm_id
             LEFT JOIN orders o ON p.product_id = o.product_id
             WHERE p.user_id = ?
             GROUP BY p.product_id
             ORDER BY p.created_at DESC`,
            [req.user.user_id]
        );

        res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });

    } catch (error) {
        console.error('My products fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching your products'
        });
    }
});

// @route   GET /api/products/:id
// @desc    Get single product by ID with details
// @access  Public
router.get('/:id', async (req, res) => {
    try {
        const [products] = await db.query(
            `SELECT p.*, u.full_name as farmer_name, u.location as farmer_location, 
                    u.phone as farmer_phone, u.email as farmer_email,
                    f.farm_name, f.farm_size, f.farming_type,
                    COALESCE(AVG(r.rating), 0) as avg_rating, 
                    COUNT(DISTINCT r.review_id) as review_count,
                    COUNT(DISTINCT o.order_id) as total_sales
             FROM products p
             JOIN users u ON p.user_id = u.user_id
             LEFT JOIN farms f ON p.farm_id = f.farm_id
             LEFT JOIN reviews r ON p.product_id = r.product_id
             LEFT JOIN orders o ON p.product_id = o.product_id AND o.payment_status = 'paid'
             WHERE p.product_id = ?
             GROUP BY p.product_id`,
            [req.params.id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Get recent reviews
        const [reviews] = await db.query(
            `SELECT r.*, u.full_name as reviewer_name
             FROM reviews r
             JOIN users u ON r.reviewer_id = u.user_id
             WHERE r.product_id = ?
             ORDER BY r.created_at DESC
             LIMIT 5`,
            [req.params.id]
        );

        res.status(200).json({
            success: true,
            data: {
                product: products[0],
                reviews: reviews
            }
        });

    } catch (error) {
        console.error('Product fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching product'
        });
    }
});

// @route   PUT /api/products/:id
// @desc    Update product
// @access  Private (Farmers only)
router.put('/:id', authenticateToken, isFarmer, productValidation, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        // Check if product belongs to user
        const [products] = await db.query(
            'SELECT * FROM products WHERE product_id = ? AND user_id = ?',
            [req.params.id, req.user.user_id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        const { product_name, category, description, price_per_unit, unit_type, 
                available_quantity, minimum_order, is_organic, is_available } = req.body;

        await db.query(
            `UPDATE products 
             SET product_name = ?, category = ?, description = ?, price_per_unit = ?, 
                 unit_type = ?, available_quantity = ?, minimum_order = ?, 
                 is_organic = ?, is_available = ?
             WHERE product_id = ?`,
            [product_name, category, description, price_per_unit, unit_type, 
             available_quantity, minimum_order, is_organic, is_available, req.params.id]
        );

        const [updatedProduct] = await db.query(
            'SELECT * FROM products WHERE product_id = ?',
            [req.params.id]
        );

        res.status(200).json({
            success: true,
            message: 'Product updated successfully',
            data: updatedProduct[0]
        });

    } catch (error) {
        console.error('Product update error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating product'
        });
    }
});

// @route   DELETE /api/products/:id
// @desc    Delete product
// @access  Private (Farmers only)
router.delete('/:id', authenticateToken, isFarmer, async (req, res) => {
    try {
        // Check if product belongs to user
        const [products] = await db.query(
            'SELECT * FROM products WHERE product_id = ? AND user_id = ?',
            [req.params.id, req.user.user_id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check if product has pending orders
        const [orders] = await db.query(
            'SELECT * FROM orders WHERE product_id = ? AND order_status NOT IN ("delivered", "cancelled")',
            [req.params.id]
        );

        if (orders.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete product with pending orders'
            });
        }

        await db.query(
            'DELETE FROM products WHERE product_id = ?',
            [req.params.id]
        );

        res.status(200).json({
            success: true,
            message: 'Product deleted successfully'
        });

    } catch (error) {
        console.error('Product deletion error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error deleting product'
        });
    }
});

module.exports = router;
