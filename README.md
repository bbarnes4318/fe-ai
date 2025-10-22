# Vapi AI Qualification System

A complete voice AI qualification system for final expense insurance using Vapi.ai, Node.js/Express backend, PostgreSQL database, and DigitalOcean deployment.

## Overview

This system manages AI voice qualification calls with smart state management to handle:
- Mid-call disconnections (resume from last question)
- Failed agent transfers (bypass AI for already qualified callers)
- Automatic qualification data expiration (30 minutes)

## Architecture

- **Voice AI**: Vapi.ai for phone calls
- **Backend**: Node.js with Express
- **Database**: DigitalOcean Managed PostgreSQL
- **Deployment**: DigitalOcean App Platform
- **Repository**: https://github.com/bbarnes4318/fe-ai.git

## The 4 Qualification Questions

All must be answered "Yes" to qualify:

1. **Living Situation**: "Do you live independently and not in a nursing home or assisted living facility?"
2. **Power of Attorney**: "Do you make your own financial decisions without the need for a power of attorney?"
3. **Active Payment Method**: "If we find a plan that meets your needs and stays within your budget, do you have an active bank account or credit card to fund the policy?"
4. **Time to Speak to Agent**: "Do you have a few minutes to see how much coverage we can get you qualified for with a licensed agent?"

## Quick Start

1. Clone the repository
2. Set up DigitalOcean Managed PostgreSQL database
3. Configure environment variables
4. Deploy to DigitalOcean App Platform
5. Configure Vapi.ai webhooks
6. Test the system

## Documentation

See the complete setup guide in the project files for detailed instructions on:
- DigitalOcean database setup
- App Platform deployment
- Vapi.ai configuration
- Testing and monitoring

## License

Private project for final expense insurance qualification system.
