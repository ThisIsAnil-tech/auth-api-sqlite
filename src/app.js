const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

// Route files
const authRoutes = require('./routes/authRoutes');
const { sequelize } = require('./config/database');

const app = express();

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Enable CORS
app.use(cors());

// Set security headers
app.use(helmet());

// Mount routers
app.use('/api/auth', authRoutes);

// Test route
app.get('/api/health', async (req, res) => {
    try {
        // Test database connection
        await sequelize.authenticate();
        
        res.status(200).json({
            success: true,
            message: 'Auth API is running',
            timestamp: new Date().toISOString(),
            database: 'Connected',
            uptime: process.uptime()
        });
    } catch (error) {
        res.status(200).json({
            success: true,
            message: 'Auth API is running',
            timestamp: new Date().toISOString(),
            database: 'Disconnected',
            error: error.message,
            uptime: process.uptime()
        });
    }
});

// API Documentation
app.get('/api', (req, res) => {
    res.json({
        name: 'Authentication API',
        version: '1.0.0',
        description: 'Role-based authentication API with SQLite',
        database: 'SQLite',
        endpoints: {
            auth: {
                register: 'POST /api/auth/register',
                login: 'POST /api/auth/login',
                getMe: 'GET /api/auth/me (Protected)',
                updateDetails: 'PUT /api/auth/updatedetails (Protected)',
                updatePassword: 'PUT /api/auth/updatepassword (Protected)'
            },
            admin: {
                getAllUsers: 'GET /api/auth/users (Admin)',
                getUser: 'GET /api/auth/users/:id (Admin)',
                updateUserRole: 'PUT /api/auth/users/:id/role (Admin)',
                toggleUserStatus: 'PUT /api/auth/users/:id/status (Admin)',
                deleteUser: 'DELETE /api/auth/users/:id (Admin)'
            },
            system: {
                health: 'GET /api/health',
                apiDocs: 'GET /api'
            }
        }
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
        suggestion: 'Visit GET /api for available endpoints'
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: 'Server error',
        error: process.env.NODE_ENV === 'development' ? err.message : {}
    });
});

module.exports = app;