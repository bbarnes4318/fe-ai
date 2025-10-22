/**
 * Database Migration Script for DigitalOcean PostgreSQL
 * This script creates the database schema and sets up the tables
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Database connection configuration for DigitalOcean
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false // Required for DigitalOcean Managed Database
    },
    max: 20, // Maximum number of clients in the pool
    idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
    connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
});

/**
 * Run the database migration
 */
async function migrate() {
    let client;
    
    try {
        console.log('🔄 Starting database migration...');
        
        // Connect to the database
        client = await pool.connect();
        console.log('✅ Connected to DigitalOcean PostgreSQL database');
        
        // Read and execute the schema file
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
        
        console.log('📄 Executing schema.sql...');
        await client.query(schemaSQL);
        console.log('✅ Database schema created successfully');
        
        // Verify the tables were created
        const result = await client.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'caller_qualifications'
        `);
        
        if (result.rows.length > 0) {
            console.log('✅ caller_qualifications table created successfully');
        } else {
            throw new Error('❌ caller_qualifications table was not created');
        }
        
        // Test the views
        const viewResult = await client.query('SELECT COUNT(*) FROM active_qualifications');
        console.log('✅ active_qualifications view is working');
        
        const statsResult = await client.query('SELECT * FROM qualification_stats');
        console.log('✅ qualification_stats view is working');
        
        console.log('🎉 Database migration completed successfully!');
        
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error('Full error:', error);
        process.exit(1);
    } finally {
        if (client) {
            client.release();
        }
        await pool.end();
    }
}

/**
 * Rollback the migration (drop tables)
 */
async function rollback() {
    let client;
    
    try {
        console.log('🔄 Starting database rollback...');
        
        client = await pool.connect();
        console.log('✅ Connected to DigitalOcean PostgreSQL database');
        
        // Drop tables in reverse order
        await client.query('DROP VIEW IF EXISTS qualification_stats CASCADE');
        await client.query('DROP VIEW IF EXISTS active_qualifications CASCADE');
        await client.query('DROP FUNCTION IF EXISTS cleanup_expired_qualifications() CASCADE');
        await client.query('DROP TRIGGER IF EXISTS update_caller_qualifications_updated_at ON caller_qualifications CASCADE');
        await client.query('DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE');
        await client.query('DROP TABLE IF EXISTS caller_qualifications CASCADE');
        
        console.log('✅ Database rollback completed successfully');
        
    } catch (error) {
        console.error('❌ Rollback failed:', error.message);
        process.exit(1);
    } finally {
        if (client) {
            client.release();
        }
        await pool.end();
    }
}

// Handle command line arguments
const command = process.argv[2];

if (command === 'rollback') {
    rollback();
} else {
    migrate();
}
