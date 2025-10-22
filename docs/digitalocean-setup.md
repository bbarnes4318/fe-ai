# DigitalOcean Setup Guide

This guide walks you through setting up the Vapi Qualification System on DigitalOcean App Platform with a managed PostgreSQL database.

## Prerequisites

- DigitalOcean account
- GitHub repository: https://github.com/bbarnes4318/fe-ai.git
- Vapi.ai account and API key

## Step 1: Create DigitalOcean Managed PostgreSQL Database

### 1.1 Create Database Cluster

1. Log into your DigitalOcean dashboard
2. Navigate to **Databases** in the left sidebar
3. Click **Create Database**
4. Choose **PostgreSQL** as the database engine
5. Select **Version 15** (recommended)
6. Choose **Single Node** for the cluster configuration
7. Select **Basic** plan with **1 GB RAM, 1 vCPU, 10 GB SSD**
8. Choose **New York 1** as the region (or closest to your users)
9. Name your database: `vapi-qualification-db`
10. Click **Create Database**

### 1.2 Configure Database Settings

1. Once created, click on your database name
2. Go to **Settings** tab
3. Enable **Connection Pooling** (recommended for App Platform)
4. Set **Pool Size** to 20 connections
5. Go to **Users & Databases** tab
6. Create a new database user:
   - Username: `vapi_user`
   - Password: Generate a strong password (save this!)
7. Create a new database:
   - Database name: `vapi_qualification`
8. Grant the user access to the database

### 1.3 Get Connection String

1. Go to **Connection Details** tab
2. Copy the **Connection String** (it will look like):
   ```
   postgresql://vapi_user:password@host:port/vapi_qualification?sslmode=require
   ```
3. Save this connection string - you'll need it for the App Platform

## Step 2: Create DigitalOcean App Platform Application

### 2.1 Create New App

1. Navigate to **Apps** in the left sidebar
2. Click **Create App**
3. Choose **GitHub** as the source
4. Connect your GitHub account if not already connected
5. Select repository: `bbarnes4318/fe-ai`
6. Choose branch: `main`
7. Click **Next**

### 2.2 Configure App Settings

1. **App Name**: `vapi-qualification-system`
2. **Region**: Same as your database (New York 1)
3. **Plan**: Basic ($5/month)
4. **Instance Size**: Basic ($5/month)
5. **Instance Count**: 1

### 2.3 Configure Build Settings

1. **Source Directory**: `/` (root)
2. **Build Command**: `npm install`
3. **Run Command**: `npm start`
4. **HTTP Port**: `8080`

### 2.4 Configure Environment Variables

Add these environment variables in the App Platform:

```
NODE_ENV=production
PORT=8080
LOG_LEVEL=info
DATABASE_URL=postgresql://vapi_user:your_password@host:port/vapi_qualification?sslmode=require
VAPI_API_KEY=your_vapi_api_key_here
VAPI_WEBHOOK_SECRET=your_webhook_secret_here
AGENT_PHONE_NUMBER=+1234567890
APP_URL=https://your-app.ondigitalocean.app
```

**Important**: Replace the placeholder values with your actual credentials.

### 2.5 Configure Health Check

1. **HTTP Path**: `/health`
2. **Initial Delay**: 10 seconds
3. **Period**: 10 seconds
4. **Timeout**: 5 seconds
5. **Success Threshold**: 1
6. **Failure Threshold**: 3

### 2.6 Connect to Database

1. In the App Platform dashboard, go to your app
2. Click **Settings** tab
3. Click **Databases** section
4. Click **Connect Database**
5. Select your PostgreSQL database
6. The connection will be automatically configured

## Step 3: Deploy the Application

### 3.1 Initial Deployment

1. Click **Create Resources** to deploy your app
2. Wait for the build and deployment to complete (5-10 minutes)
3. Check the **Activity** tab for any errors

### 3.2 Run Database Migration

1. Once deployed, go to your app's **Console** tab
2. Run the migration command:
   ```bash
   npm run migrate
   ```
3. Verify the migration completed successfully

### 3.3 Test the Application

1. Go to your app's URL (e.g., `https://your-app.ondigitalocean.app`)
2. You should see the API documentation
3. Test the health endpoint: `https://your-app.ondigitalocean.app/health`

## Step 4: Configure Custom Domain (Optional)

### 4.1 Add Custom Domain

1. In your app's **Settings** tab
2. Go to **Domains** section
3. Click **Add Domain**
4. Enter your domain name
5. Follow the DNS configuration instructions

### 4.2 SSL Certificate

DigitalOcean automatically provides SSL certificates for your domains.

## Step 5: Monitor and Maintain

### 5.1 View Logs

1. Go to your app's **Runtime Logs** tab
2. Monitor for any errors or issues
3. Use the **Metrics** tab to monitor performance

### 5.2 Database Monitoring

1. Go to your database dashboard
2. Monitor **Connection Count**, **CPU Usage**, **Memory Usage**
3. Set up alerts for high usage

### 5.3 Backup Configuration

1. In your database settings
2. Configure **Automated Backups**
3. Set backup retention period (7-30 days recommended)

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check DATABASE_URL format
   - Verify database user permissions
   - Ensure SSL is enabled

2. **App Won't Start**
   - Check environment variables
   - Verify build command
   - Check runtime logs

3. **Health Check Failing**
   - Verify /health endpoint
   - Check app logs
   - Ensure database is accessible

### Getting Help

1. Check DigitalOcean documentation
2. Review app logs in the dashboard
3. Test locally with the same environment variables

## Cost Estimation

- **App Platform**: $5/month (Basic plan)
- **Managed Database**: $15/month (Basic plan)
- **Total**: ~$20/month

## Security Considerations

1. **Environment Variables**: Never commit secrets to GitHub
2. **Database Access**: Use connection pooling
3. **SSL**: Always use SSL for database connections
4. **Firewall**: Configure database firewall rules if needed
5. **Backups**: Regular automated backups are essential

## Next Steps

After completing this setup:

1. Configure Vapi.ai webhooks (see Vapi Configuration Guide)
2. Test the complete system
3. Set up monitoring and alerts
4. Configure automated backups
5. Test failover scenarios
