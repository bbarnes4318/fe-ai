/**
 * Vapi.ai Service
 * Handles Vapi.ai integration and assistant configuration
 */

const { logger } = require('../utils/logger');

class VapiService {
    
    /**
     * Generate dynamic system prompt based on caller status
     * @param {Object} callerStatus - Current caller status
     * @returns {string} System prompt for Vapi assistant
     */
    generateSystemPrompt(callerStatus) {
        const { status, currentQuestion, questionsCompleted, answers } = callerStatus;
        
        let basePrompt = `You are a professional insurance qualification specialist calling about final expense insurance. Your goal is to qualify the caller by asking 4 specific questions. Be friendly, professional, and efficient.

IMPORTANT QUALIFICATION RULES:
- All 4 questions must be answered "Yes" to qualify
- If ANY question is answered "No", the caller is disqualified
- Be direct and clear with your questions
- Don't explain the questions, just ask them
- If disqualified, politely end the call`;

        // Add status-specific instructions
        switch (status) {
            case 'qualified_awaiting_transfer':
                return basePrompt + `

CALLER STATUS: This caller has already been qualified and is waiting for agent transfer.
ACTION: Skip all qualification questions and transfer directly to an agent.
TRANSFER: Use the transfer_to_agent function immediately.`;

            case 'in_progress':
                const questionText = this.getQuestionText(currentQuestion);
                return basePrompt + `

CALLER STATUS: This caller was previously disconnected during qualification.
PROGRESS: ${questionsCompleted} of 4 questions completed.
NEXT QUESTION: Ask question ${currentQuestion}: "${questionText}"
ACTION: Continue from where they left off.`;

            case 'disqualified':
                return basePrompt + `

CALLER STATUS: This caller was previously disqualified.
ACTION: Politely inform them they don't qualify and end the call.`;

            case 'new':
            default:
                return basePrompt + `

CALLER STATUS: New caller.
ACTION: Start with question 1 and ask all 4 qualification questions in order.`;
        }
    }

    /**
     * Get the text for a specific question number
     * @param {number} questionNumber - Question number (1-4)
     * @returns {string} Question text
     */
    getQuestionText(questionNumber) {
        const questions = {
            1: "Do you live independently and not in a nursing home or assisted living facility?",
            2: "Do you make your own financial decisions without the need for a power of attorney?",
            3: "If we find a plan that meets your needs and stays within your budget, do you have an active bank account or credit card to fund the policy?",
            4: "Do you have a few minutes to see how much coverage we can get you qualified for with a licensed agent?"
        };
        
        return questions[questionNumber] || questions[1];
    }

    /**
     * Generate Vapi assistant configuration
     * @param {string} systemPrompt - System prompt for the assistant
     * @param {Object} callerStatus - Current caller status
     * @returns {Object} Vapi assistant configuration
     */
    generateAssistantConfig(systemPrompt, callerStatus) {
        const { status, currentQuestion } = callerStatus;
        
        const config = {
            assistant: {
                name: "Final Expense Qualification Specialist",
                model: {
                    provider: "openai",
                    model: "gpt-4",
                    temperature: 0.3,
                    maxTokens: 150
                },
                voice: {
                    provider: "elevenlabs",
                    voiceId: "21m00Tcm4TlvDq8ikWAM", // Professional female voice
                    stability: 0.5,
                    similarityBoost: 0.8
                },
                systemMessage: systemPrompt,
                firstMessage: this.generateFirstMessage(callerStatus),
                functions: this.generateFunctionDefinitions(),
                endCallMessage: "Thank you for your time. Have a great day!",
                endCallPhrases: [
                    "goodbye",
                    "thank you",
                    "have a great day",
                    "talk to you later"
                ],
                interruptionThreshold: 500,
                backgroundSound: "office",
                silenceTimeoutSeconds: 30,
                responseDelaySeconds: 0.5,
                maxDurationSeconds: 300
            },
            server: {
                url: `${process.env.APP_URL || 'https://your-app.ondigitalocean.app'}/vapi/webhook`
            }
        };

        // Add transfer configuration if caller is qualified
        if (status === 'qualified_awaiting_transfer') {
            config.assistant.transferPhoneNumber = process.env.AGENT_PHONE_NUMBER;
            config.assistant.transferMessage = "I'm transferring you to a licensed agent who can help you with your final expense insurance needs.";
        }

        return config;
    }

    /**
     * Generate the first message based on caller status
     * @param {Object} callerStatus - Current caller status
     * @returns {string} First message to say
     */
    generateFirstMessage(callerStatus) {
        const { status, currentQuestion } = callerStatus;
        
        switch (status) {
            case 'qualified_awaiting_transfer':
                return "Hello! I'm transferring you to a licensed agent who can help you with your final expense insurance needs.";
                
            case 'in_progress':
                const questionText = this.getQuestionText(currentQuestion);
                return `Hello! I'm calling about final expense insurance. I see we were in the middle of qualifying you. Let me continue with question ${currentQuestion}: ${questionText}`;
                
            case 'disqualified':
                return "Hello! I'm calling about final expense insurance. I see from our records that you don't currently qualify, but I wanted to check if anything has changed in your situation.";
                
            case 'new':
            default:
                return "Hello! I'm calling about final expense insurance. I'd like to ask you a few quick questions to see if you qualify for coverage. Is this a good time to talk?";
        }
    }

    /**
     * Generate function definitions for Vapi
     * @returns {Array} Array of function definitions
     */
    generateFunctionDefinitions() {
        return [
            {
                name: "save_answer",
                description: "Save the caller's answer to a qualification question",
                parameters: {
                    type: "object",
                    properties: {
                        questionNumber: {
                            type: "integer",
                            description: "The question number (1-4)",
                            minimum: 1,
                            maximum: 4
                        },
                        answer: {
                            type: "string",
                            description: "The caller's answer (yes/no)",
                            enum: ["yes", "no", "y", "n"]
                        }
                    },
                    required: ["questionNumber", "answer"]
                }
            },
            {
                name: "transfer_to_agent",
                description: "Transfer the qualified caller to a licensed agent",
                parameters: {
                    type: "object",
                    properties: {
                        reason: {
                            type: "string",
                            description: "Reason for transfer",
                            enum: ["qualified", "requested_agent"]
                        }
                    },
                    required: ["reason"]
                }
            },
            {
                name: "mark_disqualified",
                description: "Mark the caller as disqualified",
                parameters: {
                    type: "object",
                    properties: {
                        reason: {
                            type: "string",
                            description: "Reason for disqualification",
                            enum: ["living_situation", "power_of_attorney", "payment_method", "time_availability"]
                        }
                    },
                    required: ["reason"]
                }
            }
        ];
    }

    /**
     * Generate assistant request response for Vapi
     * @param {Object} callerStatus - Current caller status
     * @returns {Object} Assistant request response
     */
    generateAssistantRequest(callerStatus) {
        const systemPrompt = this.generateSystemPrompt(callerStatus);
        const assistantConfig = this.generateAssistantConfig(systemPrompt, callerStatus);
        
        logger.info('Generated assistant request', {
            status: callerStatus.status,
            currentQuestion: callerStatus.currentQuestion,
            hasTransfer: !!assistantConfig.assistant.transferPhoneNumber
        });

        return assistantConfig;
    }

    /**
     * Validate webhook payload from Vapi
     * @param {Object} payload - Webhook payload
     * @returns {boolean} Whether payload is valid
     */
    validateWebhookPayload(payload) {
        const requiredFields = ['type'];
        
        for (const field of requiredFields) {
            if (!payload[field]) {
                logger.warn('Invalid webhook payload - missing required field', {
                    field,
                    payload
                });
                return false;
            }
        }

        // Validate specific event types
        switch (payload.type) {
            case 'function-call':
                return payload.functionCall && payload.functionCall.name && payload.functionCall.parameters;
            case 'status-update':
                return payload.call && payload.call.id;
            case 'message':
                return payload.message && payload.message.type;
            case 'end-of-call-report':
                return payload.call && payload.call.id;
            default:
                return true; // Allow unknown event types
        }
    }

    /**
     * Process function call from Vapi
     * @param {Object} functionCall - Function call data
     * @returns {Object} Processing result
     */
    processFunctionCall(functionCall) {
        const { name, parameters } = functionCall;
        
        logger.info('Processing Vapi function call', {
            functionName: name,
            parameters
        });

        switch (name) {
            case 'save_answer':
                return this.validateSaveAnswer(parameters);
            case 'transfer_to_agent':
                return this.validateTransferToAgent(parameters);
            case 'mark_disqualified':
                return this.validateMarkDisqualified(parameters);
            default:
                logger.warn('Unknown function call', { name, parameters });
                return { valid: false, error: 'Unknown function' };
        }
    }

    /**
     * Validate save_answer function parameters
     * @param {Object} parameters - Function parameters
     * @returns {Object} Validation result
     */
    validateSaveAnswer(parameters) {
        const { questionNumber, answer } = parameters;
        
        if (!questionNumber || questionNumber < 1 || questionNumber > 4) {
            return { valid: false, error: 'Invalid question number' };
        }
        
        if (!answer || !['yes', 'no', 'y', 'n'].includes(answer.toLowerCase())) {
            return { valid: false, error: 'Invalid answer format' };
        }
        
        return { valid: true };
    }

    /**
     * Validate transfer_to_agent function parameters
     * @param {Object} parameters - Function parameters
     * @returns {Object} Validation result
     */
    validateTransferToAgent(parameters) {
        const { reason } = parameters;
        
        if (!reason || !['qualified', 'requested_agent'].includes(reason)) {
            return { valid: false, error: 'Invalid transfer reason' };
        }
        
        return { valid: true };
    }

    /**
     * Validate mark_disqualified function parameters
     * @param {Object} parameters - Function parameters
     * @returns {Object} Validation result
     */
    validateMarkDisqualified(parameters) {
        const { reason } = parameters;
        
        if (!reason || !['living_situation', 'power_of_attorney', 'payment_method', 'time_availability'].includes(reason)) {
            return { valid: false, error: 'Invalid disqualification reason' };
        }
        
        return { valid: true };
    }
}

module.exports = { VapiService };
