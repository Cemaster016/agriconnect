const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Validation rules
const orderValidation = [
    body('product_id').isInt().withMessage('Valid product ID is required'),
    body('quantity').isFloat({ min: 0.01 }).withMessage('Quantity must be greater than 0'),
    body('delivery_address').trim().notEmpty().withMessage('Delivery address is required'),
    body('delivery_phone').trim().notEmpty().withMessage('Delivery phone is required')
];

// @route   POST /api/orders
// @desc    Create new order
// @access  Private
router.post('/', authenticateToken, orderValidation, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const { product_id, quantity, delivery_address, delivery_phone, notes } = req.body;

        // Get product details
        const [products] = await db.query(
            'SELECT * FROM products WHERE product_id = ? AND is_available = TRUE',
            [product_id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found or not available'
            });
        }

        const product = products[0];

        // Check if enough quantity available
        if (product.available_quantity < quantity) {
            return res.status(400).json({
                success: false,
                message: `Only ${product.available_quantity} ${product.unit_type} available`
            });
        }

        // Check minimum order quantity
        if (quantity < product.minimum_order) {
            return res.status(400).json({
                success: false,
                message: `Minimum order is ${product.minimum_order} ${product.unit_type}`
            });
        }

        // Check user is not ordering from themselves
        if (product.user_id === req.user.user_id) {
            return res.status(400).json({
                success: false,
                message: 'You cannot order your own products'
            });
        }

        // Calculate total amount
        const unit_price = product.price_per_unit;
        const total_amount = quantity * unit_price;

        // Create order
        const [result] = await db.query(
            `INSERT INTO orders (buyer_id, farmer_id, product_id, quantity, unit_price, 
                                total_amount, delivery_address, delivery_phone, notes) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [req.user.user_id, product.user_id, product_id, quantity, unit_price, 
             total_amount, delivery_address, delivery_phone, notes || null]
        );

        // Update product quantity
        await db.query(
            'CALL update_product_quantity(?, ?)',
            [product_id, quantity]
        );

        // Get the new order with details
        const [newOrder] = await db.query(
            `SELECT o.*, p.product_name, p.unit_type, u.full_name as farmer_name
             FROM orders o
             JOIN products p ON o.product_id = p.product_id
             JOIN users u ON o.farmer_id = u.user_id
             WHERE o.order_id = ?`,
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Order placed successfully',
            data: newOrder[0]
        });

    } catch (error) {
        console.error('Order creation error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error creating order'
        });
    }
});

// @route   GET /api/orders
// @desc    Get all orders for logged-in user (buyer or farmer)
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { status, role } = req.query;
        
        let query = `
            SELECT o.*, 
                   p.product_name, p.unit_type, p.product_image,
                   buyer.full_name as buyer_name, buyer.phone as buyer_phone,
                   farmer.full_name as farmer_name, farmer.phone as farmer_phone
            FROM orders o
            JOIN products p ON o.product_id = p.product_id
            JOIN users buyer ON o.buyer_id = buyer.user_id
            JOIN users farmer ON o.farmer_id = farmer.user_id
            WHERE 1=1
        `;
        const params = [];

        // Filter by role (buyer or farmer)
        if (role === 'buyer' || req.user.user_role === 'buyer') {
            query += ' AND o.buyer_id = ?';
            params.push(req.user.user_id);
        } else if (role === 'farmer' || req.user.user_role === 'farmer') {
            query += ' AND o.farmer_id = ?';
            params.push(req.user.user_id);
        } else {
            // If neither specified, show all user's orders (as buyer and farmer)
            query += ' AND (o.buyer_id = ? OR o.farmer_id = ?)';
            params.push(req.user.user_id, req.user.user_id);
        }

        if (status) {
            query += ' AND o.order_status = ?';
            params.push(status);
        }

        query += ' ORDER BY o.order_date DESC';

        const [orders] = await db.query(query, params);

        res.status(200).json({
            success: true,
            count: orders.length,
            data: orders
        });

    } catch (error) {
        console.error('Orders fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching orders'
        });
    }
});

// @route   GET /api/orders/:id
// @desc    Get single order by ID
// @access  Private
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const [orders] = await db.query(
            `SELECT o.*, 
                    p.product_name, p.unit_type, p.product_image, p.category,
                    buyer.full_name as buyer_name, buyer.phone as buyer_phone, 
                    buyer.email as buyer_email, buyer.location as buyer_location,
                    farmer.full_name as farmer_name, farmer.phone as farmer_phone,
                    farmer.email as farmer_email, farmer.location as farmer_location,
                    f.farm_name
             FROM orders o
             JOIN products p ON o.product_id = p.product_id
             JOIN users buyer ON o.buyer_id = buyer.user_id
             JOIN users farmer ON o.farmer_id = farmer.user_id
             LEFT JOIN farms f ON p.farm_id = f.farm_id
             WHERE o.order_id = ? AND (o.buyer_id = ? OR o.farmer_id = ?)`,
            [req.params.id, req.user.user_id, req.user.user_id]
        );

        if (orders.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        res.status(200).json({
            success: true,
            data: orders[0]
        });

    } catch (error) {
        console.error('Order fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching order'
        });
    }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status (for farmers)
// @access  Private (Farmers only)
router.put('/:id/status', authenticateToken, async (req, res) => {
    try {
        const { order_status } = req.body;

        const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
        if (!validStatuses.includes(order_status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid order status'
            });
        }

        // Check if order belongs to farmer
        const [orders] = await db.query(
            'SELECT * FROM orders WHERE order_id = ? AND farmer_id = ?',
            [req.params.id, req.user.user_id]
        );

        if (orders.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order not found or you are not authorized'
            });
        }

        await db.query(
            'UPDATE orders SET order_status = ? WHERE order_id = ?',
            [order_status, req.params.id]
        );

        const [updatedOrder] = await db.query(
            `SELECT o.*, p.product_name
             FROM orders o
             JOIN products p ON o.product_id = p.product_id
             WHERE o.order_id = ?`,
            [req.params.id]
        );

        res.status(200).json({
            success: true,
            message: 'Order status updated successfully',
            data: updatedOrder[0]
        });

    } catch (error) {
        console.error('Order status update error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating order status'
        });
    }
});

// @route   PUT /api/orders/:id/payment
// @desc    Update payment status
// @access  Private
router.put('/:id/payment', authenticateToken, async (req, res) => {
    try {
        const { payment_status } = req.body;

        const validStatuses = ['pending', 'paid', 'failed', 'refunded'];
        if (!validStatuses.includes(payment_status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment status'
            });
        }

        // Check if order belongs to user
        const [orders] = await db.query(
            'SELECT * FROM orders WHERE order_id = ? AND (buyer_id = ? OR farmer_id = ?)',
            [req.params.id, req.user.user_id, req.user.user_id]
        );

        if (orders.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order not found or you are not authorized'
            });
        }

        await db.query(
            'UPDATE orders SET payment_status = ? WHERE order_id = ?',
            [payment_status, req.params.id]
        );

        const [updatedOrder] = await db.query(
            'SELECT * FROM orders WHERE order_id = ?',
            [req.params.id]
        );

        res.status(200).json({
            success: true,
            message: 'Payment status updated successfully',
            data: updatedOrder[0]
        });

    } catch (error) {
        console.error('Payment status update error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating payment status'
        });
    }
});

// @route   POST /api/orders/:id/cancel
// @desc    Cancel order
// @access  Private
router.post('/:id/cancel', authenticateToken, async (req, res) => {
    try {
        // Check if order exists and belongs to user
        const [orders] = await db.query(
            'SELECT * FROM orders WHERE order_id = ? AND (buyer_id = ? OR farmer_id = ?)',
            [req.params.id, req.user.user_id, req.user.user_id]
        );

        if (orders.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order not found or you are not authorized'
            });
        }

        const order = orders[0];

        // Check if order can be cancelled
        if (['delivered', 'cancelled'].includes(order.order_status)) {
            return res.status(400).json({
                success: false,
                message: 'This order cannot be cancelled'
            });
        }

        // Restore product quantity
        await db.query(
            'UPDATE products SET available_quantity = available_quantity + ?, is_available = TRUE WHERE product_id = ?',
            [order.quantity, order.product_id]
        );

        // Update order status
        await db.query(
            'UPDATE orders SET order_status = ?, payment_status = ? WHERE order_id = ?',
            ['cancelled', order.payment_status === 'paid' ? 'refunded' : 'pending', req.params.id]
        );

        res.status(200).json({
            success: true,
            message: 'Order cancelled successfully'
        });

    } catch (error) {
        console.error('Order cancellation error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error cancelling order'
        });
    }
});

// @route   GET /api/orders/stats/summary
// @desc    Get order statistics
// @access  Private
router.get('/stats/summary', authenticateToken, async (req, res) => {
    try {
        let stats = {};

        if (req.user.user_role === 'farmer') {
            const [farmerStats] = await db.query(
                `SELECT 
                    COUNT(*) as total_orders,
                    SUM(CASE WHEN order_status = 'pending' THEN 1 ELSE 0 END) as pending_orders,
                    SUM(CASE WHEN order_status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_orders,
                    SUM(CASE WHEN order_status = 'delivered' THEN 1 ELSE 0 END) as delivered_orders,
                    SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END) as total_revenue,
                    SUM(CASE WHEN payment_status = 'pending' THEN total_amount ELSE 0 END) as pending_payments
                 FROM orders
                 WHERE farmer_id = ?`,
                [req.user.user_id]
            );
            stats = farmerStats[0];
        } else {
            const [buyerStats] = await db.query(
                `SELECT 
                    COUNT(*) as total_orders,
                    SUM(CASE WHEN order_status = 'pending' THEN 1 ELSE 0 END) as pending_orders,
                    SUM(CASE WHEN order_status = 'delivered' THEN 1 ELSE 0 END) as delivered_orders,
                    SUM(total_amount) as total_spent
                 FROM orders
                 WHERE buyer_id = ?`,
                [req.user.user_id]
            );
            stats = buyerStats[0];
        }

        res.status(200).json({
            success: true,
            data: stats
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
