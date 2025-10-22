/**
 * Database Seed Script for DigitalOcean PostgreSQL
 * This script populates the database with test data
 */

const { Pool } = require('pg');
require('dotenv').config();

// Database connection configuration for DigitalOcean
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false // Required for DigitalOcean Managed Database
    },
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

/**
 * Seed the database with test data
 */
async function seed() {
    let client;
    
    try {
        console.log('🌱 Starting database seeding...');
        
        // Connect to the database
        client = await pool.connect();
        console.log('✅ Connected to DigitalOcean PostgreSQL database');
        
        // Clear existing test data
        await client.query('DELETE FROM caller_qualifications WHERE phone_number LIKE \'+1555%\'');
        console.log('🧹 Cleared existing test data');
        
        // Insert test scenarios
        const testData = [
            {
                phone_number: '+1555000001',
                living_independently: true,
                power_of_attorney: true,
                active_payment_method: true,
                time_to_speak_agent: true,
                is_qualified: true,
                is_awaiting_transfer: true,
                current_question: 5, // All questions completed
                questions_completed: 4,
                last_call_id: 'test-call-001'
            },
            {
                phone_number: '+1555000002',
                living_independently: true,
                power_of_attorney: false, // Disqualified
                active_payment_method: null,
                time_to_speak_agent: null,
                is_qualified: false,
                is_disqualified: true,
                current_question: 2,
                questions_completed: 2,
                last_call_id: 'test-call-002'
            },
            {
                phone_number: '+1555000003',
                living_independently: true,
                power_of_attorney: true,
                active_payment_method: null,
                time_to_speak_agent: null,
                is_qualified: false,
                is_awaiting_transfer: false,
                current_question: 3,
                questions_completed: 2,
                last_call_id: 'test-call-003'
            },
            {
                phone_number: '+1555000004',
                living_independently: null,
                power_of_attorney: null,
                active_payment_method: null,
                time_to_speak_agent: null,
                is_qualified: false,
                is_awaiting_transfer: false,
                current_question: 1,
                questions_completed: 0,
                last_call_id: 'test-call-004'
            }
        ];
        
        // Insert test data
        for (const data of testData) {
            await client.query(`
                INSERT INTO caller_qualifications (
                    phone_number,
                    living_independently,
                    power_of_attorney,
                    active_payment_method,
                    time_to_speak_agent,
                    is_qualified,
                    is_awaiting_transfer,
                    is_disqualified,
                    current_question,
                    questions_completed,
                    last_call_id,
                    expires_at
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            `, [
                data.phone_number,
                data.living_independently,
                data.power_of_attorney,
                data.active_payment_method,
                data.time_to_speak_agent,
                data.is_qualified,
                data.is_awaiting_transfer,
                data.is_disqualified,
                data.current_question,
                data.questions_completed,
                data.last_call_id,
                new Date(Date.now() + 30 * 60 * 1000) // 30 minutes from now
            ]);
        }
        
        console.log('✅ Test data inserted successfully');
        
        // Verify the data
        const result = await client.query('SELECT COUNT(*) FROM caller_qualifications WHERE phone_number LIKE \'+1555%\'');
        console.log(`📊 Inserted ${result.rows[0].count} test records`);
        
        // Show qualification stats
        const stats = await client.query('SELECT * FROM qualification_stats');
        console.log('📈 Current qualification statistics:', stats.rows[0]);
        
        console.log('🎉 Database seeding completed successfully!');
        
    } catch (error) {
        console.error('❌ Seeding failed:', error.message);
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
 * Clear all test data
 */
async function clear() {
    let client;
    
    try {
        console.log('🧹 Clearing test data...');
        
        client = await pool.connect();
        await client.query('DELETE FROM caller_qualifications WHERE phone_number LIKE \'+1555%\'');
        
        console.log('✅ Test data cleared successfully');
        
    } catch (error) {
        console.error('❌ Clear failed:', error.message);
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

if (command === 'clear') {
    clear();
} else {
    seed();
}
