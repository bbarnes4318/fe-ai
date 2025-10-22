/**
 * Qualification Management Routes
 * API endpoints for managing caller qualifications
 */

const express = require('express');
const { logger } = require('../utils/logger');
const { asyncHandler, createError } = require('../middleware/errorHandler');
const { QualificationService } = require('../services/qualificationService');

const router = express.Router();
const qualificationService = new QualificationService();

/**
 * Get qualification status for a phone number
 * GET /qualification/status/:phoneNumber
 */
router.get('/status/:phoneNumber', asyncHandler(async (req, res) => {
    const { phoneNumber } = req.params;
    
    if (!phoneNumber || !phoneNumber.match(/^\+?[1-9]\d{1,14}$/)) {
        throw createError('Invalid phone number format', 400);
    }

    try {
        const status = await qualificationService.getCallerStatus(phoneNumber);
        
        logger.qualification(phoneNumber, 'status-requested', {
            status: status.status,
            currentQuestion: status.currentQuestion
        });

        res.json({
            success: true,
            data: status
        });
        
    } catch (error) {
        logger.error('Failed to get qualification status', {
            phoneNumber,
            error: error.message
        });
        throw error;
    }
}));

/**
 * Reset qualification for a phone number
 * POST /qualification/reset/:phoneNumber
 */
router.post('/reset/:phoneNumber', asyncHandler(async (req, res) => {
    const { phoneNumber } = req.params;
    
    if (!phoneNumber || !phoneNumber.match(/^\+?[1-9]\d{1,14}$/)) {
        throw createError('Invalid phone number format', 400);
    }

    try {
        await qualificationService.resetQualification(phoneNumber);
        
        logger.qualification(phoneNumber, 'reset', {
            resetBy: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.json({
            success: true,
            message: 'Qualification reset successfully'
        });
        
    } catch (error) {
        logger.error('Failed to reset qualification', {
            phoneNumber,
            error: error.message
        });
        throw error;
    }
}));

/**
 * Get qualification statistics
 * GET /qualification/stats
 */
router.get('/stats', asyncHandler(async (req, res) => {
    try {
        const stats = await qualificationService.getQualificationStats();
        
        res.json({
            success: true,
            data: stats
        });
        
    } catch (error) {
        logger.error('Failed to get qualification stats', {
            error: error.message
        });
        throw error;
    }
}));

/**
 * Clean up expired qualifications
 * POST /qualification/cleanup
 */
router.post('/cleanup', asyncHandler(async (req, res) => {
    try {
        const deletedCount = await qualificationService.cleanupExpiredQualifications();
        
        logger.info('Manual cleanup completed', {
            deletedCount,
            requestedBy: req.ip
        });

        res.json({
            success: true,
            message: `Cleaned up ${deletedCount} expired qualifications`
        });
        
    } catch (error) {
        logger.error('Failed to cleanup expired qualifications', {
            error: error.message
        });
        throw error;
    }
}));

/**
 * Get detailed qualification data for a phone number
 * GET /qualification/details/:phoneNumber
 */
router.get('/details/:phoneNumber', asyncHandler(async (req, res) => {
    const { phoneNumber } = req.params;
    
    if (!phoneNumber || !phoneNumber.match(/^\+?[1-9]\d{1,14}$/)) {
        throw createError('Invalid phone number format', 400);
    }

    try {
        const details = await qualificationService.getQualificationDetails(phoneNumber);
        
        if (!details) {
            throw createError('Qualification not found', 404);
        }

        res.json({
            success: true,
            data: details
        });
        
    } catch (error) {
        logger.error('Failed to get qualification details', {
            phoneNumber,
            error: error.message
        });
        throw error;
    }
}));

/**
 * Update qualification manually (admin endpoint)
 * PUT /qualification/update/:phoneNumber
 */
router.put('/update/:phoneNumber', asyncHandler(async (req, res) => {
    const { phoneNumber } = req.params;
    const updates = req.body;
    
    if (!phoneNumber || !phoneNumber.match(/^\+?[1-9]\d{1,14}$/)) {
        throw createError('Invalid phone number format', 400);
    }

    // Validate update data
    const allowedFields = [
        'living_independently',
        'power_of_attorney', 
        'active_payment_method',
        'time_to_speak_agent',
        'is_qualified',
        'is_awaiting_transfer',
        'is_disqualified',
        'current_question',
        'questions_completed'
    ];

    const validUpdates = {};
    for (const [key, value] of Object.entries(updates)) {
        if (allowedFields.includes(key)) {
            validUpdates[key] = value;
        }
    }

    if (Object.keys(validUpdates).length === 0) {
        throw createError('No valid fields to update', 400);
    }

    try {
        const result = await qualificationService.updateQualification(phoneNumber, validUpdates);
        
        logger.qualification(phoneNumber, 'manual-update', {
            updates: validUpdates,
            updatedBy: req.ip
        });

        res.json({
            success: true,
            data: result,
            message: 'Qualification updated successfully'
        });
        
    } catch (error) {
        logger.error('Failed to update qualification', {
            phoneNumber,
            updates: validUpdates,
            error: error.message
        });
        throw error;
    }
}));

module.exports = router;
