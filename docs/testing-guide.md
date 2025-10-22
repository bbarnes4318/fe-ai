# Testing and Verification Guide

This comprehensive guide covers testing the Vapi Qualification System locally and in production.

## Prerequisites

- Node.js 18+ installed locally
- DigitalOcean database access
- Vapi.ai account
- ngrok for local webhook testing (optional)

## Part 1: Local Testing

### 1.1 Environment Setup

```bash
# Clone repository
git clone https://github.com/bbarnes4318/fe-ai.git
cd fe-ai

# Install dependencies
npm install

# Set up environment
cp env.example .env
```

Edit `.env` with your local values:
```env
DATABASE_URL=postgresql://username:password@host:port/database?sslmode=require
VAPI_API_KEY=your_vapi_api_key_here
VAPI_WEBHOOK_SECRET=your_webhook_secret_here
AGENT_PHONE_NUMBER=+1234567890
LOG_LEVEL=debug
```

### 1.2 Database Setup

```bash
# Run database migration
npm run migrate

# Seed with test data
npm run seed
```

### 1.3 Start Local Server

```bash
# Start development server
npm run dev
```

Server will start on `http://localhost:8080`

### 1.4 Test Basic Endpoints

#### Health Check
```bash
curl http://localhost:8080/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 123.456,
  "environment": "development",
  "version": "1.0.0"
}
```

#### API Documentation
```bash
curl http://localhost:8080/
```

#### Qualification Status
```bash
curl http://localhost:8080/qualification/status/+1555000001
```

#### Qualification Stats
```bash
curl http://localhost:8080/qualification/stats
```

## Part 2: Vapi Webhook Testing

### 2.1 Set Up ngrok (Optional)

```bash
# Install ngrok
npm install -g ngrok

# Start ngrok tunnel
ngrok http 8080
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)

### 2.2 Configure Vapi Webhooks

1. Go to Vapi dashboard → Settings → Webhooks
2. Set **Webhook URL**: `https://abc123.ngrok.io/vapi/webhook`
3. Set **Assistant Request URL**: `https://abc123.ngrok.io/vapi/assistant-request`

### 2.3 Test Assistant Request

```bash
curl -X POST https://abc123.ngrok.io/vapi/assistant-request \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "+1555000001"}'
```

### 2.4 Test Webhook Events

#### Function Call Webhook
```bash
curl -X POST https://abc123.ngrok.io/vapi/webhook \
  -H "Content-Type: application/json" \
  -H "x-vapi-signature: sha256=test" \
  -d '{
    "type": "function-call",
    "call": {
      "id": "test-call-001",
      "phoneNumber": "+1555000001"
    },
    "functionCall": {
      "name": "save_answer",
      "parameters": {
        "questionNumber": 1,
        "answer": "yes"
      }
    }
  }'
```

#### Status Update Webhook
```bash
curl -X POST https://abc123.ngrok.io/vapi/webhook \
  -H "Content-Type: application/json" \
  -H "x-vapi-signature: sha256=test" \
  -d '{
    "type": "status-update",
    "call": {
      "id": "test-call-001",
      "phoneNumber": "+1555000001",
      "status": "in-progress"
    }
  }'
```

## Part 3: Database Testing

### 3.1 Test Database Connection

```bash
# Test connection
node -e "
const { testConnection } = require('./src/database/connection');
testConnection().then(result => console.log('Connection:', result));
"
```

### 3.2 Test Qualification Flow

#### Create New Qualification
```bash
curl -X POST http://localhost:8080/qualification/status/+1555000005
```

#### Save Answer
```bash
curl -X POST http://localhost:8080/vapi/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "type": "function-call",
    "call": {"phoneNumber": "+1555000005"},
    "functionCall": {
      "name": "save_answer",
      "parameters": {"questionNumber": 1, "answer": "yes"}
    }
  }'
```

#### Check Status
```bash
curl http://localhost:8080/qualification/status/+1555000005
```

### 3.3 Test Complete Qualification Flow

```bash
# Answer all 4 questions
for i in {1..4}; do
  curl -X POST http://localhost:8080/vapi/webhook \
    -H "Content-Type: application/json" \
    -d "{
      \"type\": \"function-call\",
      \"call\": {\"phoneNumber\": \"+1555000005\"},
      \"functionCall\": {
        \"name\": \"save_answer\",
        \"parameters\": {\"questionNumber\": $i, \"answer\": \"yes\"}
      }
    }"
done

# Check final status
curl http://localhost:8080/qualification/status/+1555000005
```

## Part 4: Production Testing

### 4.1 Deploy to DigitalOcean

Follow the DigitalOcean setup guide to deploy your app.

### 4.2 Test Production Endpoints

```bash
# Health check
curl https://your-app.ondigitalocean.app/health

# API documentation
curl https://your-app.ondigitalocean.app/

# Qualification status
curl https://your-app.ondigitalocean.app/qualification/status/+1555000001
```

### 4.3 Test Vapi Integration

1. Configure Vapi webhooks to point to your production app
2. Test phone calls
3. Monitor app logs
4. Verify database updates

## Part 5: Load Testing

### 5.1 Test Concurrent Calls

```bash
# Install artillery for load testing
npm install -g artillery

# Create load test script
cat > load-test.yml << EOF
config:
  target: 'https://your-app.ondigitalocean.app'
  phases:
    - duration: 60
      arrivalRate: 10
scenarios:
  - name: "Health Check"
    requests:
      - get:
          url: "/health"
  - name: "Qualification Status"
    requests:
      - get:
          url: "/qualification/status/+1555000001"
EOF

# Run load test
artillery run load-test.yml
```

### 5.2 Test Database Performance

```bash
# Test database connection pooling
node -e "
const { getPoolStats } = require('./src/database/connection');
console.log('Pool Stats:', getPoolStats());
"
```

## Part 6: Error Testing

### 6.1 Test Error Scenarios

#### Invalid Phone Number
```bash
curl http://localhost:8080/qualification/status/invalid-phone
```

#### Missing Environment Variables
```bash
# Temporarily remove DATABASE_URL
unset DATABASE_URL
npm start
```

#### Database Connection Failure
```bash
# Test with wrong database URL
DATABASE_URL="postgresql://wrong:password@localhost:5432/wrong" npm start
```

### 6.2 Test Recovery Scenarios

#### Database Reconnection
```bash
# Stop database, start app, then restart database
# App should reconnect automatically
```

#### Webhook Failures
```bash
# Test with invalid webhook signature
curl -X POST http://localhost:8080/vapi/webhook \
  -H "Content-Type: application/json" \
  -H "x-vapi-signature: invalid" \
  -d '{"type": "test"}'
```

## Part 7: Monitoring and Logging

### 7.1 Check Application Logs

```bash
# Local logs
tail -f logs/app.log

# DigitalOcean logs (via dashboard)
# Go to App Platform → Your App → Runtime Logs
```

### 7.2 Monitor Database Performance

```bash
# Check database stats
curl http://localhost:8080/qualification/stats
```

### 7.3 Test Cleanup Jobs

```bash
# Test expired qualification cleanup
curl -X POST http://localhost:8080/qualification/cleanup
```

## Part 8: Security Testing

### 8.1 Test Webhook Security

```bash
# Test without signature
curl -X POST http://localhost:8080/vapi/webhook \
  -H "Content-Type: application/json" \
  -d '{"type": "test"}'

# Test with invalid signature
curl -X POST http://localhost:8080/vapi/webhook \
  -H "Content-Type: application/json" \
  -H "x-vapi-signature: sha256=invalid" \
  -d '{"type": "test"}'
```

### 8.2 Test Rate Limiting

```bash
# Test rate limiting
for i in {1..150}; do
  curl http://localhost:8080/health &
done
```

### 8.3 Test Input Validation

```bash
# Test SQL injection attempts
curl -X POST http://localhost:8080/qualification/status/'; DROP TABLE caller_qualifications; --
```

## Part 9: Performance Testing

### 9.1 Test Response Times

```bash
# Test health endpoint response time
time curl http://localhost:8080/health

# Test qualification status response time
time curl http://localhost:8080/qualification/status/+1555000001
```

### 9.2 Test Memory Usage

```bash
# Monitor memory usage
node -e "
const { getPoolStats } = require('./src/database/connection');
setInterval(() => {
  console.log('Pool Stats:', getPoolStats());
  console.log('Memory Usage:', process.memoryUsage());
}, 5000);
"
```

## Part 10: Integration Testing

### 10.1 Test Complete User Journey

1. **New Caller**: Call Vapi number, answer all questions
2. **Disconnection**: Call, answer 2 questions, hang up, call back
3. **Disqualification**: Call, answer "No" to any question
4. **Transfer Failure**: Call, qualify, transfer fails, call back

### 10.2 Test Data Persistence

```bash
# Create qualification
curl -X POST http://localhost:8080/vapi/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "type": "function-call",
    "call": {"phoneNumber": "+1555000006"},
    "functionCall": {
      "name": "save_answer",
      "parameters": {"questionNumber": 1, "answer": "yes"}
    }
  }'

# Restart server
npm start

# Check if data persists
curl http://localhost:8080/qualification/status/+1555000006
```

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check DATABASE_URL format
   - Verify database is running
   - Check firewall settings

2. **Webhooks Not Working**
   - Check webhook URLs
   - Verify signature verification
   - Check app logs

3. **Performance Issues**
   - Monitor database connections
   - Check memory usage
   - Review query performance

### Getting Help

1. Check application logs
2. Review database logs
3. Test individual components
4. Use debugging tools

## Best Practices

1. **Test Early and Often**: Test each component as you build it
2. **Automate Testing**: Set up automated test suites
3. **Monitor Performance**: Track response times and resource usage
4. **Test Edge Cases**: Test error scenarios and recovery
5. **Document Issues**: Keep track of problems and solutions

## Next Steps

After completing testing:

1. Set up monitoring and alerts
2. Create automated test suites
3. Document test procedures
4. Train team on testing processes
5. Plan for continuous testing
