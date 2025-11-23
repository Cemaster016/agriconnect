const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Test database connection
require('./config/database');

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/farms', require('./routes/farms'));
app.use('/api/crops', require('./routes/crops'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));

// Welcome route
app.get('/', (req, res) => {
    res.json({
        message: 'Welcome to AgriConnect API',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth',
            farms: '/api/farms',
            crops: '/api/crops',
            products: '/api/products',
            orders: '/api/orders'
        },
        documentation: 'https://github.com/agriconnect/api-docs'
    });
});

// Health check route
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🌾 AgriConnect API Server                              ║
║                                                           ║
║   Status: Running                                         ║
║   Port: ${PORT}                                            ║
║   Environment: ${process.env.NODE_ENV || 'development'}                                   ║
║   Time: ${new Date().toLocaleString()}                    ║
║                                                           ║
║   API Endpoints:                                          ║
║   • Auth:     http://localhost:${PORT}/api/auth            ║
║   • Farms:    http://localhost:${PORT}/api/farms           ║
║   • Crops:    http://localhost:${PORT}/api/crops           ║
║   • Products: http://localhost:${PORT}/api/products        ║
║   • Orders:   http://localhost:${PORT}/api/orders          ║
║                                                           ║
║   Ready to connect farmers with the world! 🚀            ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
    `);
});

module.exports = app;
