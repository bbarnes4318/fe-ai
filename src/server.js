/**
 * Vapi Qualification System - Main Server
 * Express.js server with Vapi.ai webhook integration for DigitalOcean App Platform
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Import our modules
const db = require('./database/connection');
const vapiRoutes = require('./routes/vapi');
const qualificationRoutes = require('./routes/qualification');
const { logger } = require('./utils/logger');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 8080;

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
}));

// CORS configuration for Vapi.ai webhooks
app.use(cors({
    origin: process.env.NODE_ENV === 'production' 
        ? ['https://api.vapi.ai', 'https://dashboard.vapi.ai'] 
        : true,
    credentials: true
}));

// Compression for better performance
app.use(compression());

// Rate limiting for webhook endpoints
const webhookLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many webhook requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
});

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
    logger.info(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString()
    });
    next();
});

// Health check endpoint for DigitalOcean App Platform
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV,
        version: process.env.npm_package_version || '1.0.0'
    });
});

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Vapi Qualification System API',
        version: '1.0.0',
        endpoints: {
            health: '/health',
            vapi: {
                assistantRequest: '/vapi/assistant-request',
                webhook: '/vapi/webhook'
            },
            qualification: {
                status: '/qualification/status/:phoneNumber',
                reset: '/qualification/reset/:phoneNumber'
            }
        }
    });
});

// API routes
app.use('/vapi', webhookLimiter, vapiRoutes);
app.use('/qualification', qualificationRoutes);

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        error: 'Endpoint not found',
        path: req.originalUrl,
        method: req.method
    });
});

// Global error handler
app.use(errorHandler);

// Graceful shutdown handling
process.on('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    logger.info('SIGINT received, shutting down gracefully');
    process.exit(0);
});

// Start server
app.listen(PORT, () => {
    logger.info(`🚀 Vapi Qualification System server running on port ${PORT}`);
    logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    logger.info(`📊 Health check available at: http://localhost:${PORT}/health`);
});

module.exports = app;
