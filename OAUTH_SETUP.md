# Google OAuth Setup Guide

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "New Project" or select existing project
3. Name your project (e.g., "Smart QA Extension")

## Step 2: Enable APIs

1. Go to "APIs & Services" > "Library"
2. Search and enable:
   - **Google+ API** (for user info)
   - **Gmail API** (if sending emails)

## Step 3: Create OAuth Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth 2.0 Client IDs"
3. Choose "Desktop application"
4. Name it "Smart QA VS Code Extension"
5. No redirect URI needed (uses out-of-band flow)

## Step 4: Configure Extension

1. Copy your **Client ID** and **Client Secret**
2. Open `src/oauth-service.ts`
3. Replace these values:

```typescript
private readonly CLIENT_ID = 'YOUR_CLIENT_ID_HERE';
private readonly CLIENT_SECRET = 'YOUR_CLIENT_SECRET_HERE';
```

## Step 5: Test Authentication

1. Compile and install the extension
2. Click "Sign in with Gmail" 
3. Browser will open for Google OAuth
4. Grant permissions and copy the authorization code
5. Paste the code in VS Code input box
6. You should be authenticated!

## Security Notes

- Client credentials are embedded in extension code
- For production, consider using VS Code's built-in authentication API
- Store sensitive data in VS Code secrets storage only

## Troubleshooting

**Authorization code not working?**
- Make sure you copy the complete code
- Code expires quickly, paste immediately
- Ensure your Google Cloud app is configured as "Desktop application"

**Authentication fails?**
- Check Client ID/Secret are correct
- Verify redirect URI matches exactly
- Ensure APIs are enabled in Google Cloud Console