/**
 * Database Connection Module for DigitalOcean PostgreSQL
 * Optimized for DigitalOcean Managed Database with connection pooling
 */

const { Pool } = require('pg');
const { logger } = require('../utils/logger');

// Database connection configuration optimized for DigitalOcean
const poolConfig = {
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false // Required for DigitalOcean Managed Database
    },
    // Connection pool settings optimized for DigitalOcean App Platform
    max: 20, // Maximum number of clients in the pool
    min: 2,  // Minimum number of clients in the pool
    idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
    connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
    acquireTimeoutMillis: 60000, // Return an error after 60 seconds if a client could not be acquired
    createTimeoutMillis: 30000, // Return an error after 30 seconds if a client could not be created
    destroyTimeoutMillis: 5000, // Return an error after 5 seconds if a client could not be destroyed
    reapIntervalMillis: 1000, // Check for idle clients every 1 second
    createRetryIntervalMillis: 200, // Wait 200ms between retries
    maxUses: 7500, // Close (and replace) a connection after it has been used 7500 times
};

// Create the connection pool
const pool = new Pool(poolConfig);

// Handle pool errors
pool.on('error', (err, client) => {
    logger.error('Unexpected error on idle client', {
        error: err.message,
        stack: err.stack
    });
});

// Handle pool connect events
pool.on('connect', (client) => {
    logger.debug('New client connected to database');
});

// Handle pool acquire events
pool.on('acquire', (client) => {
    logger.debug('Client acquired from pool');
});

// Handle pool remove events
pool.on('remove', (client) => {
    logger.debug('Client removed from pool');
});

/**
 * Execute a query with automatic connection management
 * @param {string} text - SQL query text
 * @param {Array} params - Query parameters
 * @returns {Promise<Object>} Query result
 */
async function query(text, params = []) {
    const start = Date.now();
    let client;
    
    try {
        client = await pool.connect();
        const result = await client.query(text, params);
        const duration = Date.now() - start;
        
        logger.debug('Database query executed', {
            duration: `${duration}ms`,
            rows: result.rowCount,
            query: text.substring(0, 100) + (text.length > 100 ? '...' : '')
        });
        
        return result;
    } catch (error) {
        const duration = Date.now() - start;
        
        logger.error('Database query failed', {
            error: error.message,
            duration: `${duration}ms`,
            query: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
            params: params
        });
        
        throw error;
    } finally {
        if (client) {
            client.release();
        }
    }
}

/**
 * Execute a transaction with automatic rollback on error
 * @param {Function} callback - Function that receives a client and should return a promise
 * @returns {Promise<Object>} Transaction result
 */
async function transaction(callback) {
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        await client.query('ROLLBACK');
        logger.error('Transaction rolled back', {
            error: error.message,
            stack: error.stack
        });
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Get database connection pool statistics
 * @returns {Object} Pool statistics
 */
function getPoolStats() {
    return {
        totalCount: pool.totalCount,
        idleCount: pool.idleCount,
        waitingCount: pool.waitingCount
    };
}

/**
 * Test database connection
 * @returns {Promise<boolean>} Connection status
 */
async function testConnection() {
    try {
        const result = await query('SELECT NOW() as current_time');
        logger.info('Database connection test successful', {
            currentTime: result.rows[0].current_time
        });
        return true;
    } catch (error) {
        logger.error('Database connection test failed', {
            error: error.message
        });
        return false;
    }
}

/**
 * Clean up expired qualifications
 * @returns {Promise<number>} Number of expired qualifications cleaned up
 */
async function cleanupExpiredQualifications() {
    try {
        const result = await query('SELECT cleanup_expired_qualifications() as deleted_count');
        const deletedCount = result.rows[0].deleted_count;
        
        if (deletedCount > 0) {
            logger.info('Cleaned up expired qualifications', {
                deletedCount: deletedCount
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
 * Gracefully close the database connection pool
 * @returns {Promise<void>}
 */
async function closePool() {
    try {
        await pool.end();
        logger.info('Database connection pool closed');
    } catch (error) {
        logger.error('Error closing database pool', {
            error: error.message
        });
    }
}

// Handle process termination
process.on('SIGTERM', closePool);
process.on('SIGINT', closePool);

module.exports = {
    query,
    transaction,
    getPoolStats,
    testConnection,
    cleanupExpiredQualifications,
    closePool
};
