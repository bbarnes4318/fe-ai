-- Vapi Qualification System Database Schema
-- Optimized for DigitalOcean Managed PostgreSQL

-- Enable UUID extension for better primary keys
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create the main qualification tracking table
CREATE TABLE IF NOT EXISTS caller_qualifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(20) NOT NULL,
    
    -- Qualification question answers (all must be 'yes' to qualify)
    living_independently BOOLEAN DEFAULT NULL,
    power_of_attorney BOOLEAN DEFAULT NULL,
    active_payment_method BOOLEAN DEFAULT NULL,
    time_to_speak_agent BOOLEAN DEFAULT NULL,
    
    -- Status tracking
    is_qualified BOOLEAN DEFAULT FALSE,
    is_awaiting_transfer BOOLEAN DEFAULT FALSE,
    is_disqualified BOOLEAN DEFAULT FALSE,
    
    -- Progress tracking
    current_question INTEGER DEFAULT 1, -- 1-4, tracks which question to ask next
    questions_completed INTEGER DEFAULT 0, -- 0-4, how many questions answered
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 minutes'),
    
    -- Call tracking
    last_call_id VARCHAR(100), -- Vapi call ID for tracking
    transfer_attempts INTEGER DEFAULT 0, -- Track failed transfer attempts
    
    -- Indexes for performance
    CONSTRAINT valid_phone_number CHECK (phone_number ~ '^\+?[1-9]\d{1,14}$'),
    CONSTRAINT valid_question_number CHECK (current_question >= 1 AND current_question <= 4),
    CONSTRAINT valid_questions_completed CHECK (questions_completed >= 0 AND questions_completed <= 4)
);

-- Create indexes for optimal performance on DigitalOcean
CREATE INDEX IF NOT EXISTS idx_caller_qualifications_phone ON caller_qualifications(phone_number);
CREATE INDEX IF NOT EXISTS idx_caller_qualifications_expires ON caller_qualifications(expires_at);
CREATE INDEX IF NOT EXISTS idx_caller_qualifications_qualified ON caller_qualifications(is_qualified);
CREATE INDEX IF NOT EXISTS idx_caller_qualifications_awaiting ON caller_qualifications(is_awaiting_transfer);
CREATE INDEX IF NOT EXISTS idx_caller_qualifications_updated ON caller_qualifications(updated_at);

-- Create a function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_caller_qualifications_updated_at 
    BEFORE UPDATE ON caller_qualifications 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create a function to clean up expired qualifications
CREATE OR REPLACE FUNCTION cleanup_expired_qualifications()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM caller_qualifications 
    WHERE expires_at < NOW();
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Create a view for active qualifications (not expired)
CREATE VIEW active_qualifications AS
SELECT 
    id,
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
    created_at,
    updated_at,
    expires_at,
    last_call_id,
    transfer_attempts
FROM caller_qualifications
WHERE expires_at > NOW();

-- Create a view for qualification statistics
CREATE VIEW qualification_stats AS
SELECT 
    COUNT(*) as total_qualifications,
    COUNT(CASE WHEN is_qualified = TRUE THEN 1 END) as qualified_count,
    COUNT(CASE WHEN is_disqualified = TRUE THEN 1 END) as disqualified_count,
    COUNT(CASE WHEN is_awaiting_transfer = TRUE THEN 1 END) as awaiting_transfer_count,
    COUNT(CASE WHEN expires_at > NOW() THEN 1 END) as active_qualifications,
    AVG(questions_completed) as avg_questions_completed
FROM caller_qualifications;

-- Grant necessary permissions (adjust based on your DigitalOcean setup)
-- These will be set up when you create the database user in DigitalOcean
