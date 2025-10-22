/**
 * Vapi.ai Webhook Routes
 * Handles all webhook events from Vapi.ai for the qualification system
 */

const express = require('express');
const crypto = require('crypto');
const { logger } = require('../utils/logger');
const { asyncHandler, createError } = require('../middleware/errorHandler');
const { QualificationService } = require('../services/qualificationService');
const { VapiService } = require('../services/vapiService');

const router = express.Router();
const qualificationService = new QualificationService();
const vapiService = new VapiService();

/**
 * Verify Vapi webhook signature
 * @param {string} signature - Webhook signature from headers
 * @param {string} payload - Raw request body
 * @returns {boolean} Whether signature is valid
 */
function verifyWebhookSignature(signature, payload) {
    if (!process.env.VAPI_WEBHOOK_SECRET) {
        logger.warn('VAPI_WEBHOOK_SECRET not configured, skipping signature verification');
        return true; // Allow in development
    }

    const expectedSignature = crypto
        .createHmac('sha256', process.env.VAPI_WEBHOOK_SECRET)
        .update(payload, 'utf8')
        .digest('hex');

    const providedSignature = signature.replace('sha256=', '');
    
    return crypto.timingSafeEqual(
        Buffer.from(expectedSignature, 'hex'),
        Buffer.from(providedSignature, 'hex')
    );
}

/**
 * Assistant Request Webhook
 * Called when a call starts to get the initial assistant configuration
 * POST /vapi/assistant-request
 */
router.post('/assistant-request', asyncHandler(async (req, res) => {
    const { phoneNumber } = req.body;
    
    logger.webhook('assistant-request', req.body);
    
    if (!phoneNumber) {
        throw createError('Phone number is required', 400);
    }

    try {
        // Get caller's qualification status
        const callerStatus = await qualificationService.getCallerStatus(phoneNumber);
        
        // Generate dynamic system prompt based on caller status
        const systemPrompt = vapiService.generateSystemPrompt(callerStatus);
        
        // Generate assistant configuration
        const assistantConfig = vapiService.generateAssistantConfig(systemPrompt, callerStatus);
        
        logger.qualification(phoneNumber, 'assistant-request', {
            status: callerStatus.status,
            currentQuestion: callerStatus.currentQuestion,
            questionsCompleted: callerStatus.questionsCompleted
        });

        res.json(assistantConfig);
        
    } catch (error) {
        logger.error('Assistant request failed', {
            phoneNumber,
            error: error.message,
            stack: error.stack
        });
        throw error;
    }
}));

/**
 * Main Webhook Handler
 * Handles all Vapi events (function-call, status-update, etc.)
 * POST /vapi/webhook
 */
router.post('/webhook', asyncHandler(async (req, res) => {
    const signature = req.get('x-vapi-signature');
    const payload = JSON.stringify(req.body);
    
    // Verify webhook signature
    if (!verifyWebhookSignature(signature, payload)) {
        logger.warn('Invalid webhook signature', {
            signature,
            body: req.body
        });
        throw createError('Invalid webhook signature', 401);
    }

    const { type, call, message, functionCall } = req.body;
    
    logger.webhook(type, req.body, call?.id);

    try {
        switch (type) {
            case 'function-call':
                await handleFunctionCall(functionCall, call);
                break;
                
            case 'status-update':
                await handleStatusUpdate(call);
                break;
                
            case 'message':
                await handleMessage(message, call);
                break;
                
            case 'end-of-call-report':
                await handleEndOfCallReport(call);
                break;
                
            default:
                logger.info(`Unhandled webhook type: ${type}`, { body: req.body });
        }

        res.json({ success: true });
        
    } catch (error) {
        logger.error('Webhook processing failed', {
            type,
            callId: call?.id,
            phoneNumber: call?.phoneNumber,
            error: error.message,
            stack: error.stack
        });
        throw error;
    }
}));

/**
 * Handle function call from Vapi AI
 * @param {Object} functionCall - Function call data
 * @param {Object} call - Call information
 */
async function handleFunctionCall(functionCall, call) {
    const { name, parameters } = functionCall;
    const phoneNumber = call.phoneNumber;
    
    logger.info('Processing function call', {
        functionName: name,
        phoneNumber,
        parameters
    });

    switch (name) {
        case 'save_answer':
            await qualificationService.saveAnswer(phoneNumber, parameters);
            break;
            
        case 'transfer_to_agent':
            await qualificationService.transferToAgent(phoneNumber, parameters);
            break;
            
        case 'mark_disqualified':
            await qualificationService.markDisqualified(phoneNumber, parameters);
            break;
            
        default:
            logger.warn(`Unknown function call: ${name}`, { parameters });
    }
}

/**
 * Handle status update from Vapi
 * @param {Object} call - Call information
 */
async function handleStatusUpdate(call) {
    const { status, phoneNumber } = call;
    
    logger.info('Call status update', {
        status,
        phoneNumber,
        callId: call.id
    });

    // Update call tracking in database
    await qualificationService.updateCallStatus(phoneNumber, call);
}

/**
 * Handle message from Vapi
 * @param {Object} message - Message data
 * @param {Object} call - Call information
 */
async function handleMessage(message, call) {
    // Log important messages for debugging
    if (message.type === 'transcript' && message.transcript) {
        logger.debug('Call transcript', {
            phoneNumber: call.phoneNumber,
            transcript: message.transcript,
            role: message.role
        });
    }
}

/**
 * Handle end of call report
 * @param {Object} call - Call information
 */
async function handleEndOfCallReport(call) {
    const { phoneNumber, id: callId, endedReason } = call;
    
    logger.info('Call ended', {
        phoneNumber,
        callId,
        endedReason
    });

    // Update call status and cleanup if needed
    await qualificationService.handleCallEnd(phoneNumber, call);
}

module.exports = router;
