# Gmail API Setup Guide for Smart QA

## 1. Google Cloud Console Setup

### Step 1: Create/Access Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Note your Project ID

### Step 2: Enable Gmail API
1. Go to **APIs & Services** > **Library**
2. Search for "Gmail API"
3. Click **Enable**

### Step 3: Create OAuth 2.0 Credentials
1. Go to **APIs & Services** > **Credentials**
2. Click **+ CREATE CREDENTIALS** > **OAuth client ID**
3. If prompted, configure OAuth consent screen first:
   - Choose **External** user type
   - Fill required fields (App name: "Smart QA", User support email, Developer email)
   - Add scopes: `https://www.googleapis.com/auth/gmail.send`
   - Add test users (your Gmail addresses)

4. Create OAuth client ID:
   - Application type: **Desktop application**
   - Name: "Smart QA Extension"
   - Click **Create**

5. Download the JSON file or copy:
   - Client ID: `your-client-id.apps.googleusercontent.com`
   - Client Secret: `your-client-secret`

### Step 4: Update Environment Variables
Update your `.env` file:
```env
GOOGLE_CLIENT_ID=your-actual-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-actual-client-secret
```

## 2. Alternative: Gmail App Password (Simpler)

### For Personal Gmail Accounts:
1. Enable 2-Factor Authentication on your Gmail
2. Go to [App Passwords](https://myaccount.google.com/apppasswords)
3. Generate app password for "Mail"
4. Use this 16-character password in the extension

### Benefits:
- ✅ No OAuth flow needed
- ✅ Works immediately
- ✅ More reliable for personal use
- ✅ Simpler setup

## 3. Testing Your Setup

Run the extension and:
1. Click "Setup Gmail Integration"
2. Choose your preferred method
3. Test sending an email

## 4. Troubleshooting

### OAuth Issues:
- Ensure Gmail API is enabled
- Check OAuth consent screen is configured
- Verify redirect URI matches

### App Password Issues:
- Ensure 2FA is enabled
- Generate new app password if needed
- Check Gmail address is correct

### Email Sending Issues:
- Check internet connection
- Verify credentials are stored correctly
- Try regenerating app password