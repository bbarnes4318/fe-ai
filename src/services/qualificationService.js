/**
 * Qualification Service
 * Core business logic for managing caller qualifications
 */

const { query, transaction } = require('../database/connection');
const { logger } = require('../utils/logger');
const moment = require('moment');

class QualificationService {
    
    /**
     * Get caller's current qualification status
     * @param {string} phoneNumber - Caller's phone number
     * @returns {Object} Caller status and qualification data
     */
    async getCallerStatus(phoneNumber) {
        try {
            // First, clean up any expired qualifications
            await this.cleanupExpiredQualifications();
            
            const result = await query(`
                SELECT * FROM caller_qualifications 
                WHERE phone_number = $1 
                AND expires_at > NOW()
                ORDER BY updated_at DESC 
                LIMIT 1
            `, [phoneNumber]);

            if (result.rows.length === 0) {
                return {
                    status: 'new',
                    phoneNumber,
                    currentQuestion: 1,
                    questionsCompleted: 0,
                    isQualified: false,
                    isAwaitingTransfer: false,
                    isDisqualified: false,
                    answers: {
                        livingIndependently: null,
                        powerOfAttorney: null,
                        activePaymentMethod: null,
                        timeToSpeakAgent: null
                    }
                };
            }

            const caller = result.rows[0];
            
            // Determine status based on qualification data
            let status = 'new';
            if (caller.is_qualified && caller.is_awaiting_transfer) {
                status = 'qualified_awaiting_transfer';
            } else if (caller.is_qualified) {
                status = 'qualified';
            } else if (caller.is_disqualified) {
                status = 'disqualified';
            } else if (caller.questions_completed > 0) {
                status = 'in_progress';
            }

            return {
                status,
                phoneNumber: caller.phone_number,
                currentQuestion: caller.current_question,
                questionsCompleted: caller.questions_completed,
                isQualified: caller.is_qualified,
                isAwaitingTransfer: caller.is_awaiting_transfer,
                isDisqualified: caller.is_disqualified,
                answers: {
                    livingIndependently: caller.living_independently,
                    powerOfAttorney: caller.power_of_attorney,
                    activePaymentMethod: caller.active_payment_method,
                    timeToSpeakAgent: caller.time_to_speak_agent
                },
                createdAt: caller.created_at,
                updatedAt: caller.updated_at,
                expiresAt: caller.expires_at,
                lastCallId: caller.last_call_id,
                transferAttempts: caller.transfer_attempts
            };

        } catch (error) {
            logger.error('Failed to get caller status', {
                phoneNumber,
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Save an answer to a qualification question
     * @param {string} phoneNumber - Caller's phone number
     * @param {Object} answerData - Answer data from Vapi function call
     */
    async saveAnswer(phoneNumber, answerData) {
        const { questionNumber, answer } = answerData;
        
        if (!questionNumber || !answer) {
            throw new Error('Question number and answer are required');
        }

        if (questionNumber < 1 || questionNumber > 4) {
            throw new Error('Question number must be between 1 and 4');
        }

        try {
            await transaction(async (client) => {
                // Get current qualification data
                const currentResult = await client.query(`
                    SELECT * FROM caller_qualifications 
                    WHERE phone_number = $1 
                    AND expires_at > NOW()
                    ORDER BY updated_at DESC 
                    LIMIT 1
                `, [phoneNumber]);

                let callerId;
                let currentData = null;

                if (currentResult.rows.length > 0) {
                    callerId = currentResult.rows[0].id;
                    currentData = currentResult.rows[0];
                } else {
                    // Create new qualification record
                    const insertResult = await client.query(`
                        INSERT INTO caller_qualifications (phone_number, expires_at)
                        VALUES ($1, $2)
                        RETURNING id
                    `, [phoneNumber, new Date(Date.now() + 30 * 60 * 1000)]);
                    
                    callerId = insertResult.rows[0].id;
                }

                // Map question number to database field
                const fieldMap = {
                    1: 'living_independently',
                    2: 'power_of_attorney',
                    3: 'active_payment_method',
                    4: 'time_to_speak_agent'
                };

                const fieldName = fieldMap[questionNumber];
                const isYes = answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y';

                // Update the specific answer field
                await client.query(`
                    UPDATE caller_qualifications 
                    SET 
                        ${fieldName} = $1,
                        current_question = $2,
                        questions_completed = $3,
                        updated_at = NOW()
                    WHERE id = $4
                `, [isYes, questionNumber + 1, questionNumber, callerId]);

                // Check if all questions are answered
                const updatedResult = await client.query(`
                    SELECT * FROM caller_qualifications WHERE id = $1
                `, [callerId]);

                const updated = updatedResult.rows[0];
                
                // If all 4 questions are answered, check qualification status
                if (questionNumber === 4) {
                    const allAnswered = updated.living_independently !== null &&
                                      updated.power_of_attorney !== null &&
                                      updated.active_payment_method !== null &&
                                      updated.time_to_speak_agent !== null;

                    if (allAnswered) {
                        const isQualified = updated.living_independently === true &&
                                          updated.power_of_attorney === true &&
                                          updated.active_payment_method === true &&
                                          updated.time_to_speak_agent === true;

                        await client.query(`
                            UPDATE caller_qualifications 
                            SET 
                                is_qualified = $1,
                                is_disqualified = $2,
                                questions_completed = 4,
                                current_question = 5
                            WHERE id = $3
                        `, [isQualified, !isQualified, callerId]);
                    }
                }

                logger.qualification(phoneNumber, 'answer-saved', {
                    questionNumber,
                    answer: isYes,
                    fieldName
                });
            });

        } catch (error) {
            logger.error('Failed to save answer', {
                phoneNumber,
                questionNumber,
                answer,
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Transfer caller to agent
     * @param {string} phoneNumber - Caller's phone number
     * @param {Object} transferData - Transfer data from Vapi
     */
    async transferToAgent(phoneNumber, transferData) {
        try {
            await query(`
                UPDATE caller_qualifications 
                SET 
                    is_awaiting_transfer = true,
                    transfer_attempts = transfer_attempts + 1,
                    updated_at = NOW()
                WHERE phone_number = $1 
                AND expires_at > NOW()
                AND is_qualified = true
            `, [phoneNumber]);

            logger.qualification(phoneNumber, 'transfer-initiated', {
                transferData
            });

        } catch (error) {
            logger.error('Failed to initiate transfer', {
                phoneNumber,
                transferData,
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Mark caller as disqualified
     * @param {string} phoneNumber - Caller's phone number
     * @param {Object} disqualifyData - Disqualification data
     */
    async markDisqualified(phoneNumber, disqualifyData) {
        try {
            await query(`
                UPDATE caller_qualifications 
                SET 
                    is_disqualified = true,
                    is_qualified = false,
                    is_awaiting_transfer = false,
                    updated_at = NOW()
                WHERE phone_number = $1 
                AND expires_at > NOW()
            `, [phoneNumber]);

            logger.qualification(phoneNumber, 'disqualified', {
                disqualifyData
            });

        } catch (error) {
            logger.error('Failed to mark disqualified', {
                phoneNumber,
                disqualifyData,
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Update call status
     * @param {string} phoneNumber - Caller's phone number
     * @param {Object} callData - Call data from Vapi
     */
    async updateCallStatus(phoneNumber, callData) {
        try {
            await query(`
                UPDATE caller_qualifications 
                SET 
                    last_call_id = $1,
                    updated_at = NOW()
                WHERE phone_number = $2 
                AND expires_at > NOW()
            `, [callData.id, phoneNumber]);

        } catch (error) {
            logger.error('Failed to update call status', {
                phoneNumber,
                callData,
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Handle call end
     * @param {string} phoneNumber - Caller's phone number
     * @param {Object} callData - Call data from Vapi
     */
    async handleCallEnd(phoneNumber, callData) {
        try {
            const { endedReason } = callData;
            
            // If call ended due to transfer failure, reset awaiting transfer flag
            if (endedReason === 'transfer-failed' || endedReason === 'agent-busy') {
                await query(`
                    UPDATE caller_qualifications 
                    SET 
                        is_awaiting_transfer = false,
                        updated_at = NOW()
                    WHERE phone_number = $1 
                    AND expires_at > NOW()
                `, [phoneNumber]);

                logger.qualification(phoneNumber, 'transfer-failed', {
                    endedReason
                });
            }

        } catch (error) {
            logger.error('Failed to handle call end', {
                phoneNumber,
                callData,
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Reset qualification for a phone number
     * @param {string} phoneNumber - Caller's phone number
     */
    async resetQualification(phoneNumber) {
        try {
            await query(`
                DELETE FROM caller_qualifications 
                WHERE phone_number = $1
            `, [phoneNumber]);

            logger.qualification(phoneNumber, 'reset');

        } catch (error) {
            logger.error('Failed to reset qualification', {
                phoneNumber,
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Get qualification statistics
     * @returns {Object} Qualification statistics
     */
    async getQualificationStats() {
        try {
            const result = await query('SELECT * FROM qualification_stats');
            return result.rows[0];

        } catch (error) {
            logger.error('Failed to get qualification stats', {
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Clean up expired qualifications
     * @returns {number} Number of expired qualifications cleaned up
     */
    async cleanupExpiredQualifications() {
        try {
            const result = await query('SELECT cleanup_expired_qualifications() as deleted_count');
            const deletedCount = result.rows[0].deleted_count;
            
            if (deletedCount > 0) {
                logger.info('Cleaned up expired qualifications', {
                    deletedCount
                });
            }
            
            return deletedCount;

        } catch (error) {
            logger.error('Failed to cleanup expired qualifications', {
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Get detailed qualification data
     * @param {string} phoneNumber - Caller's phone number
     * @returns {Object} Detailed qualification data
     */
    async getQualificationDetails(phoneNumber) {
        try {
            const result = await query(`
                SELECT * FROM caller_qualifications 
                WHERE phone_number = $1 
                ORDER BY updated_at DESC 
                LIMIT 1
            `, [phoneNumber]);

            if (result.rows.length === 0) {
                return null;
            }

            return result.rows[0];

        } catch (error) {
            logger.error('Failed to get qualification details', {
                phoneNumber,
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Update qualification manually
     * @param {string} phoneNumber - Caller's phone number
     * @param {Object} updates - Updates to apply
     * @returns {Object} Updated qualification data
     */
    async updateQualification(phoneNumber, updates) {
        try {
            const setClause = Object.keys(updates)
                .map((key, index) => `${key} = $${index + 2}`)
                .join(', ');

            const values = [phoneNumber, ...Object.values(updates)];

            await query(`
                UPDATE caller_qualifications 
                SET ${setClause}, updated_at = NOW()
                WHERE phone_number = $1
            `, values);

            return await this.getQualificationDetails(phoneNumber);

        } catch (error) {
            logger.error('Failed to update qualification', {
                phoneNumber,
                updates,
                error: error.message
            });
            throw error;
        }
    }
}

module.exports = { QualificationService };
