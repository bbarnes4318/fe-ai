# GitHub Integration and Deployment Guide

This guide covers how to integrate your code with GitHub and set up automated deployment to DigitalOcean App Platform.

## Prerequisites

- GitHub account
- DigitalOcean account
- Code repository: https://github.com/bbarnes4318/fe-ai.git
- DigitalOcean App Platform app created

## Step 1: GitHub Repository Setup

### 1.1 Clone the Repository

```bash
git clone https://github.com/bbarnes4318/fe-ai.git
cd fe-ai
```

### 1.2 Verify Repository Structure

Ensure your repository contains these files:
```
fe-ai/
├── .gitignore
├── README.md
├── package.json
├── env.example
├── .do/
│   └── app.yaml
├── database/
│   ├── schema.sql
│   ├── migrate.js
│   └── seed.js
├── src/
│   ├── server.js
│   ├── database/
│   │   └── connection.js
│   ├── routes/
│   │   ├── vapi.js
│   │   └── qualification.js
│   ├── services/
│   │   ├── qualificationService.js
│   │   └── vapiService.js
│   ├── middleware/
│   │   └── errorHandler.js
│   └── utils/
│       └── logger.js
└── docs/
    ├── digitalocean-setup.md
    ├── vapi-configuration.md
    └── github-deployment.md
```

### 1.3 Create Environment File

```bash
cp env.example .env
```

**Important**: Never commit the `.env` file to GitHub. It's already in `.gitignore`.

## Step 2: Configure Git and Push to GitHub

### 2.1 Configure Git User

```bash
git config user.name "Your Name"
git config user.email "your.email@example.com"
```

### 2.2 Initial Commit

```bash
git add .
git commit -m "Initial commit: Vapi Qualification System"
```

### 2.3 Push to GitHub

```bash
git push origin main
```

## Step 3: DigitalOcean App Platform Integration

### 3.1 Connect GitHub Repository

1. Go to your DigitalOcean App Platform dashboard
2. Click **Create App**
3. Choose **GitHub** as source
4. Connect your GitHub account if not already connected
5. Select repository: `bbarnes4318/fe-ai`
6. Choose branch: `main`
7. Click **Next**

### 3.2 Configure App Settings

1. **App Name**: `vapi-qualification-system`
2. **Source Directory**: `/` (root)
3. **Build Command**: `npm install`
4. **Run Command**: `npm start`
5. **HTTP Port**: `8080`

### 3.3 Configure Environment Variables

In the App Platform dashboard, add these environment variables:

```
NODE_ENV=production
PORT=8080
LOG_LEVEL=info
DATABASE_URL=postgresql://username:password@host:port/database?sslmode=require
VAPI_API_KEY=your_vapi_api_key_here
VAPI_WEBHOOK_SECRET=your_webhook_secret_here
AGENT_PHONE_NUMBER=+1234567890
APP_URL=https://your-app.ondigitalocean.app
```

### 3.4 Configure Database Connection

1. In your app settings, go to **Databases**
2. Click **Connect Database**
3. Select your PostgreSQL database
4. The connection will be automatically configured

## Step 4: Set Up Automated Deployment

### 4.1 Enable Auto-Deploy

1. In your App Platform app settings
2. Go to **Settings** → **Source**
3. Enable **Auto Deploy**
4. Choose **main** branch
5. Save settings

### 4.2 Configure Build Settings

1. **Build Command**: `npm install`
2. **Run Command**: `npm start`
3. **HTTP Port**: `8080`
4. **Health Check Path**: `/health`

## Step 5: Deploy and Test

### 5.1 Initial Deployment

1. Click **Create Resources** in App Platform
2. Wait for build and deployment (5-10 minutes)
3. Check **Activity** tab for any errors

### 5.2 Run Database Migration

1. Go to your app's **Console** tab
2. Run migration:
   ```bash
   npm run migrate
   ```
3. Verify migration completed successfully

### 5.3 Test the Application

1. Visit your app URL: `https://your-app.ondigitalocean.app`
2. Test health endpoint: `https://your-app.ondigitalocean.app/health`
3. Check logs for any errors

## Step 6: Set Up Continuous Integration

### 6.1 GitHub Actions (Optional)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to DigitalOcean

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v2
    
    - name: Deploy to DigitalOcean
      uses: digitalocean/app-action@v1
      with:
        app-name: vapi-qualification-system
        token: ${{ secrets.DIGITALOCEAN_ACCESS_TOKEN }}
```

### 6.2 Environment Secrets

In your GitHub repository:
1. Go to **Settings** → **Secrets and variables** → **Actions**
2. Add these secrets:
   - `DIGITALOCEAN_ACCESS_TOKEN`
   - `DATABASE_URL`
   - `VAPI_API_KEY`
   - `VAPI_WEBHOOK_SECRET`
   - `AGENT_PHONE_NUMBER`

## Step 7: Development Workflow

### 7.1 Local Development

```bash
# Install dependencies
npm install

# Set up environment
cp env.example .env
# Edit .env with your local values

# Run database migration
npm run migrate

# Start development server
npm run dev
```

### 7.2 Making Changes

```bash
# Make your changes
git add .
git commit -m "Description of changes"
git push origin main

# DigitalOcean will automatically deploy
```

### 7.3 Testing Changes

1. Test locally first
2. Push to GitHub
3. Monitor DigitalOcean deployment
4. Test in production
5. Rollback if needed

## Step 8: Monitoring and Maintenance

### 8.1 Monitor Deployments

1. Check **Activity** tab in App Platform
2. Monitor build logs for errors
3. Verify health checks are passing

### 8.2 Monitor Application

1. Check **Runtime Logs** for errors
2. Monitor **Metrics** for performance
3. Set up alerts for failures

### 8.3 Database Maintenance

1. Monitor database performance
2. Run cleanup jobs regularly
3. Check backup status

## Troubleshooting

### Common Issues

1. **Build Failures**
   - Check build logs in App Platform
   - Verify package.json dependencies
   - Ensure all files are committed

2. **Deployment Failures**
   - Check environment variables
   - Verify database connection
   - Check health endpoint

3. **Runtime Errors**
   - Check runtime logs
   - Verify all environment variables
   - Test database connectivity

### Getting Help

1. Check DigitalOcean documentation
2. Review GitHub Actions logs
3. Test locally with same environment
4. Check app platform logs

## Best Practices

1. **Version Control**: Always commit working code
2. **Testing**: Test locally before pushing
3. **Environment**: Keep production and development separate
4. **Security**: Never commit secrets to GitHub
5. **Monitoring**: Set up comprehensive monitoring
6. **Backup**: Regular database backups

## Cost Optimization

1. **App Platform**: Use appropriate instance sizes
2. **Database**: Monitor usage and scale as needed
3. **Storage**: Clean up old logs and data
4. **Monitoring**: Use free tier monitoring when possible

## Security Considerations

1. **Secrets**: Store all secrets in environment variables
2. **Access**: Limit repository access to authorized users
3. **SSL**: Always use HTTPS in production
4. **Database**: Use SSL connections only
5. **Monitoring**: Monitor for security issues

## Next Steps

After completing GitHub integration:

1. Set up monitoring and alerts
2. Configure automated backups
3. Test disaster recovery procedures
4. Document operational procedures
5. Train team on deployment process
