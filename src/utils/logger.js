/**
 * Logging utility for the Vapi Qualification System
 * Optimized for DigitalOcean App Platform logging
 */

const logLevel = process.env.LOG_LEVEL || 'info';

// Log levels in order of severity
const LOG_LEVELS = {
    error: 0,
    warn: 1,
    info: 2,
    debug: 3
};

/**
 * Enhanced logger with structured logging for DigitalOcean
 */
class Logger {
    constructor() {
        this.level = LOG_LEVELS[logLevel] || LOG_LEVELS.info;
    }

    /**
     * Check if a log level should be output
     * @param {string} level - Log level to check
     * @returns {boolean} Whether to log
     */
    shouldLog(level) {
        return LOG_LEVELS[level] <= this.level;
    }

    /**
     * Format log message with timestamp and metadata
     * @param {string} level - Log level
     * @param {string} message - Log message
     * @param {Object} meta - Additional metadata
     */
    log(level, message, meta = {}) {
        if (!this.shouldLog(level)) {
            return;
        }

        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            level: level.toUpperCase(),
            message,
            ...meta
        };

        // Output to console (DigitalOcean App Platform will capture this)
        console.log(JSON.stringify(logEntry));
    }

    /**
     * Log error level message
     * @param {string} message - Error message
     * @param {Object} meta - Additional metadata
     */
    error(message, meta = {}) {
        this.log('error', message, meta);
    }

    /**
     * Log warning level message
     * @param {string} message - Warning message
     * @param {Object} meta - Additional metadata
     */
    warn(message, meta = {}) {
        this.log('warn', message, meta);
    }

    /**
     * Log info level message
     * @param {string} message - Info message
     * @param {Object} meta - Additional metadata
     */
    info(message, meta = {}) {
        this.log('info', message, meta);
    }

    /**
     * Log debug level message
     * @param {string} message - Debug message
     * @param {Object} meta - Additional metadata
     */
    debug(message, meta = {}) {
        this.log('debug', message, meta);
    }

    /**
     * Log webhook events from Vapi
     * @param {string} eventType - Type of webhook event
     * @param {Object} data - Webhook data
     * @param {string} callId - Vapi call ID
     */
    webhook(eventType, data, callId = null) {
        this.info(`Vapi webhook: ${eventType}`, {
            eventType,
            callId,
            phoneNumber: data.phoneNumber || data.caller?.number,
            timestamp: new Date().toISOString()
        });
    }

    /**
     * Log qualification events
     * @param {string} phoneNumber - Caller phone number
     * @param {string} event - Qualification event
     * @param {Object} data - Event data
     */
    qualification(phoneNumber, event, data = {}) {
        this.info(`Qualification ${event}`, {
            phoneNumber,
            event,
            ...data,
            timestamp: new Date().toISOString()
        });
    }

    /**
     * Log database operations
     * @param {string} operation - Database operation
     * @param {string} table - Database table
     * @param {Object} data - Operation data
     */
    database(operation, table, data = {}) {
        this.debug(`Database ${operation}`, {
            operation,
            table,
            ...data
        });
    }

    /**
     * Log performance metrics
     * @param {string} operation - Operation name
     * @param {number} duration - Duration in milliseconds
     * @param {Object} meta - Additional metadata
     */
    performance(operation, duration, meta = {}) {
        this.info(`Performance: ${operation}`, {
            operation,
            duration: `${duration}ms`,
            ...meta
        });
    }
}

// Create and export logger instance
const logger = new Logger();

module.exports = { logger };
