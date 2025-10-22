/**
 * Global error handling middleware for the Vapi Qualification System
 * Optimized for DigitalOcean App Platform error reporting
 */

const { logger } = require('../utils/logger');

/**
 * Global error handler middleware
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
function errorHandler(err, req, res, next) {
    // Log the error with context
    logger.error('Unhandled error occurred', {
        error: err.message,
        stack: err.stack,
        url: req.url,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        body: req.body,
        query: req.query,
        params: req.params
    });

    // Determine error type and response
    let statusCode = 500;
    let message = 'Internal server error';
    let details = null;

    // Handle specific error types
    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = 'Validation error';
        details = err.details || err.message;
    } else if (err.name === 'UnauthorizedError') {
        statusCode = 401;
        message = 'Unauthorized';
    } else if (err.name === 'ForbiddenError') {
        statusCode = 403;
        message = 'Forbidden';
    } else if (err.name === 'NotFoundError') {
        statusCode = 404;
        message = 'Not found';
    } else if (err.name === 'ConflictError') {
        statusCode = 409;
        message = 'Conflict';
    } else if (err.name === 'TooManyRequestsError') {
        statusCode = 429;
        message = 'Too many requests';
    } else if (err.code === '23505') { // PostgreSQL unique constraint violation
        statusCode = 409;
        message = 'Resource already exists';
    } else if (err.code === '23503') { // PostgreSQL foreign key constraint violation
        statusCode = 400;
        message = 'Invalid reference';
    } else if (err.code === '23502') { // PostgreSQL not null constraint violation
        statusCode = 400;
        message = 'Required field missing';
    } else if (err.code === '42P01') { // PostgreSQL undefined table
        statusCode = 500;
        message = 'Database configuration error';
    } else if (err.code === 'ECONNREFUSED') {
        statusCode = 503;
        message = 'Database connection failed';
    } else if (err.code === 'ENOTFOUND') {
        statusCode = 503;
        message = 'Database host not found';
    }

    // Don't expose internal errors in production
    if (process.env.NODE_ENV === 'production' && statusCode === 500) {
        message = 'Internal server error';
        details = null;
    }

    // Send error response
    const errorResponse = {
        error: {
            message,
            statusCode,
            timestamp: new Date().toISOString(),
            path: req.path,
            method: req.method
        }
    };

    // Add details in development or for client errors
    if (details && (process.env.NODE_ENV !== 'production' || statusCode < 500)) {
        errorResponse.error.details = details;
    }

    // Add request ID if available
    if (req.id) {
        errorResponse.error.requestId = req.id;
    }

    res.status(statusCode).json(errorResponse);
}

/**
 * Create a custom error with status code
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 * @param {Object} details - Additional error details
 * @returns {Error} Custom error object
 */
function createError(message, statusCode = 500, details = null) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.details = details;
    return error;
}

/**
 * Async error wrapper for route handlers
 * @param {Function} fn - Async function to wrap
 * @returns {Function} Wrapped function
 */
function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}

/**
 * Validation error handler
 * @param {Object} validation - Validation result
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
function validationErrorHandler(validation, req, res, next) {
    if (validation.error) {
        const error = new Error('Validation failed');
        error.name = 'ValidationError';
        error.statusCode = 400;
        error.details = validation.error.details;
        return next(error);
    }
    next();
}

module.exports = {
    errorHandler,
    createError,
    asyncHandler,
    validationErrorHandler
};
