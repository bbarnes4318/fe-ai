# Deployment Checklist

Complete step-by-step checklist for deploying the Vapi Qualification System to production.

## Pre-Deployment Checklist

### ✅ Code Preparation
- [ ] All code committed to GitHub repository
- [ ] No sensitive data in code (secrets in environment variables only)
- [ ] All dependencies listed in package.json
- [ ] .gitignore configured properly
- [ ] README.md updated with project information

### ✅ Local Testing
- [ ] Application runs locally without errors
- [ ] Database migration works correctly
- [ ] All API endpoints respond correctly
- [ ] Health check endpoint working
- [ ] Logs are being generated properly

## DigitalOcean Setup

### ✅ Database Setup
- [ ] DigitalOcean Managed PostgreSQL database created
- [ ] Database user created with appropriate permissions
- [ ] Database name created (vapi_qualification)
- [ ] Connection string obtained and saved securely
- [ ] SSL connection verified
- [ ] Database firewall configured (if needed)

### ✅ App Platform Setup
- [ ] DigitalOcean App Platform app created
- [ ] GitHub repository connected
- [ ] Build settings configured:
  - [ ] Source directory: `/`
  - [ ] Build command: `npm install`
  - [ ] Run command: `npm start`
  - [ ] HTTP port: `8080`
- [ ] Health check configured:
  - [ ] Path: `/health`
  - [ ] Initial delay: 10 seconds
  - [ ] Period: 10 seconds
  - [ ] Timeout: 5 seconds

### ✅ Environment Variables
- [ ] `NODE_ENV=production`
- [ ] `PORT=8080`
- [ ] `DATABASE_URL` (from DigitalOcean database)
- [ ] `VAPI_API_KEY` (from Vapi dashboard)
- [ ] `VAPI_WEBHOOK_SECRET` (from Vapi dashboard)
- [ ] `AGENT_PHONE_NUMBER` (licensed agent's phone)
- [ ] `APP_URL` (your app's DigitalOcean URL)
- [ ] `LOG_LEVEL=info`

### ✅ Database Connection
- [ ] App Platform connected to Managed Database
- [ ] Database connection verified
- [ ] SSL connection working

## Vapi.ai Configuration

### ✅ Vapi Account Setup
- [ ] Vapi.ai account created
- [ ] API key obtained and saved securely
- [ ] Webhook secret generated and saved securely

### ✅ Webhook Configuration
- [ ] Webhook URL set to: `https://your-app.ondigitalocean.app/vapi/webhook`
- [ ] Assistant Request URL set to: `https://your-app.ondigitalocean.app/vapi/assistant-request`
- [ ] Webhook signature verification enabled
- [ ] Webhook URLs tested and working

### ✅ Assistant Configuration
- [ ] Assistant created in Vapi dashboard
- [ ] Voice settings configured (ElevenLabs recommended)
- [ ] System message configured
- [ ] Custom functions added:
  - [ ] `save_answer` function
  - [ ] `transfer_to_agent` function
  - [ ] `mark_disqualified` function
- [ ] Transfer phone number configured
- [ ] Call settings configured (max duration, recording, etc.)

### ✅ Phone Number Setup
- [ ] Phone number purchased in Vapi
- [ ] Phone number assigned to assistant
- [ ] Phone number tested with simple call

## Deployment Process

### ✅ Initial Deployment
- [ ] App Platform deployment initiated
- [ ] Build process completed successfully
- [ ] Application started without errors
- [ ] Health check passing
- [ ] App URL accessible

### ✅ Database Migration
- [ ] Database migration run successfully
- [ ] Tables created correctly
- [ ] Indexes created
- [ ] Views created
- [ ] Functions and triggers created

### ✅ Application Testing
- [ ] Health endpoint working: `https://your-app.ondigitalocean.app/health`
- [ ] API documentation accessible: `https://your-app.ondigitalocean.app/`
- [ ] Database connection working
- [ ] Logs being generated correctly

## Integration Testing

### ✅ Vapi Integration
- [ ] Assistant request webhook working
- [ ] Function call webhooks working
- [ ] Status update webhooks working
- [ ] Webhook signature verification working

### ✅ Qualification Flow Testing
- [ ] New caller scenario tested
- [ ] Disconnection recovery tested
- [ ] Disqualification scenario tested
- [ ] Transfer scenario tested
- [ ] Transfer failure recovery tested

### ✅ Database Testing
- [ ] Qualification data being saved correctly
- [ ] Status updates working
- [ ] Expired qualifications cleanup working
- [ ] Database performance acceptable

## Production Verification

### ✅ End-to-End Testing
- [ ] Complete qualification flow tested
- [ ] All 4 questions working correctly
- [ ] Transfer to agent working
- [ ] Disqualification handling working
- [ ] Recovery scenarios working

### ✅ Performance Testing
- [ ] Response times acceptable (< 2 seconds)
- [ ] Database queries optimized
- [ ] Memory usage stable
- [ ] No memory leaks detected

### ✅ Security Testing
- [ ] Webhook signature verification working
- [ ] No sensitive data exposed in logs
- [ ] Database connections secure (SSL)
- [ ] Rate limiting working correctly

## Monitoring Setup

### ✅ Application Monitoring
- [ ] DigitalOcean monitoring enabled
- [ ] Alerts configured for:
  - [ ] High CPU usage
  - [ ] High memory usage
  - [ ] Application crashes
  - [ ] Health check failures
- [ ] Log monitoring set up

### ✅ Database Monitoring
- [ ] Database performance monitoring enabled
- [ ] Connection pool monitoring
- [ ] Query performance monitoring
- [ ] Backup status monitoring

### ✅ Business Metrics
- [ ] Qualification success rate tracking
- [ ] Call volume monitoring
- [ ] Transfer success rate
- [ ] Disqualification reasons tracking

## Backup and Recovery

### ✅ Backup Configuration
- [ ] Automated database backups enabled
- [ ] Backup retention period set (7-30 days)
- [ ] Backup restoration tested
- [ ] Disaster recovery plan documented

### ✅ Recovery Testing
- [ ] Database restore tested
- [ ] Application recovery tested
- [ ] Data integrity verified after restore

## Documentation and Training

### ✅ Documentation
- [ ] Setup documentation complete
- [ ] Configuration documentation complete
- [ ] Troubleshooting guide complete
- [ ] Operational procedures documented

### ✅ Team Training
- [ ] Development team trained on system
- [ ] Operations team trained on monitoring
- [ ] Support team trained on troubleshooting
- [ ] Documentation accessible to all teams

## Go-Live Checklist

### ✅ Final Verification
- [ ] All tests passing
- [ ] Monitoring working
- [ ] Backups configured
- [ ] Team trained
- [ ] Documentation complete

### ✅ Launch Preparation
- [ ] Vapi phone number ready
- [ ] Agent phone number configured
- [ ] Support procedures in place
- [ ] Rollback plan prepared

### ✅ Launch
- [ ] System deployed and running
- [ ] All integrations working
- [ ] Monitoring active
- [ ] Team ready for support

## Post-Launch Monitoring

### ✅ First 24 Hours
- [ ] Monitor application logs
- [ ] Check database performance
- [ ] Verify webhook delivery
- [ ] Monitor call success rates
- [ ] Check for any errors

### ✅ First Week
- [ ] Review performance metrics
- [ ] Check backup status
- [ ] Monitor qualification rates
- [ ] Review any issues
- [ ] Optimize as needed

### ✅ Ongoing Maintenance
- [ ] Regular backup verification
- [ ] Performance monitoring
- [ ] Security updates
- [ ] Documentation updates
- [ ] Team training updates

## Emergency Procedures

### ✅ Incident Response
- [ ] Incident response plan documented
- [ ] Escalation procedures defined
- [ ] Rollback procedures tested
- [ ] Communication plan ready

### ✅ Recovery Procedures
- [ ] Database recovery procedures
- [ ] Application recovery procedures
- [ ] Data recovery procedures
- [ ] Service restoration procedures

## Success Criteria

### ✅ Technical Success
- [ ] Application running 99.9% uptime
- [ ] Response times < 2 seconds
- [ ] Database queries optimized
- [ ] No critical errors

### ✅ Business Success
- [ ] Qualification flow working
- [ ] Transfer success rate > 90%
- [ ] System handling expected call volume
- [ ] User experience smooth

### ✅ Operational Success
- [ ] Monitoring working
- [ ] Alerts functioning
- [ ] Team trained
- [ ] Documentation complete

## Sign-off

### ✅ Technical Sign-off
- [ ] Development team approval
- [ ] QA team approval
- [ ] DevOps team approval
- [ ] Security team approval

### ✅ Business Sign-off
- [ ] Product owner approval
- [ ] Business stakeholder approval
- [ ] Legal/compliance approval
- [ ] Executive approval

### ✅ Go-Live Authorization
- [ ] All checkboxes completed
- [ ] All tests passing
- [ ] All approvals received
- [ ] Launch authorized

---

**Deployment Date**: _______________
**Deployed By**: _______________
**Approved By**: _______________
**Production URL**: _______________
**Vapi Phone Number**: _______________
