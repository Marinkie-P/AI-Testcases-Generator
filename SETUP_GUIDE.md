# 🧠 Smart QA Setup Guide

## Quick Start (5 minutes)

### 1. 🔐 Gmail Authentication Setup

Smart QA requires Gmail authentication to access the Gemini AI API. Choose your preferred method:

#### Option A: Simple Email Setup (Recommended)
1. Open Smart QA side panel
2. Click "🔑 Setup Gmail Authentication"
3. Choose "📧 Simple Email Setup"
4. Enter your Gmail address
5. Get Gmail App Password:
   - Go to [Google App Passwords](https://myaccount.google.com/apppasswords)
   - Create new app password for "Smart QA"
   - Copy the 16-character password
6. Enter the app password in Smart QA

#### Option B: Full OAuth Setup (Advanced)
1. Create Google Cloud Project
2. Enable Gmail API
3. Create OAuth 2.0 credentials
4. Use full OAuth flow in Smart QA

### 2. 🤖 Gemini AI API Key

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a free API key
3. Copy the key (starts with "AIza...")
4. Enter in Smart QA when prompted

### 3. 🚀 Generate Your First Test Cases

1. Open Smart QA side panel
2. Enter a user story: "User can login with email and password"
3. Click "🎯 Configure Test Generation"
4. Select test types:
   - ✅ Basic Tests (functional, security, accessibility)
   - ✅ Unit Tests (if you want code)
   - ✅ Security (vulnerability testing)
   - ✅ Accessibility (WCAG compliance)
5. Choose programming language (for unit tests)
6. Select development type (Frontend/Backend/etc.)
7. Click "🚀 Generate Test Cases"

## 📧 Email Features

### Sending Test Results
After generating test cases, you can:
- **📧 Email Results**: Send via Gmail (requires setup)
- **📋 Copy Email Content**: Copy formatted email to clipboard
- **⏭️ Skip**: Just save the file

### Email Content Includes:
- 📊 Test metrics and coverage
- 📋 Complete test cases
- 🛡️ Security test highlights
- ⚡ Performance test summary
- ♿ Accessibility compliance checks
- 📎 Markdown attachment

## 🎯 Test Types Explained

### 📋 Basic Test Cases
- **Functional Tests**: Happy path, alternative flows
- **Security Tests**: SQL injection, XSS, auth bypass
- **Accessibility Tests**: Screen readers, keyboard nav
- **Edge Cases**: Network failures, timeouts
- **Performance Tests**: Load, memory, response time
- **Error Handling**: Invalid inputs, recovery

### 🧪 Unit Tests
- Framework-specific code (Jest, pytest, JUnit, etc.)
- Setup/teardown patterns
- Mocking and assertions
- Edge case testing
- Proper imports and dependencies

### 🛡️ Security Focus
- SQL Injection attempts
- Cross-Site Scripting (XSS)
- Authentication bypass
- CSRF protection
- Input validation
- Authorization checks

### ♿ Accessibility Testing
- WCAG 2.1 compliance
- Screen reader compatibility
- Keyboard navigation
- ARIA labels
- Color contrast
- Focus management

## 🔧 Configuration Options

### Test Generation Settings
```json
{
  "aiTestGen.platform": "web|mobile|desktop|api",
  "aiTestGen.language": "javascript|python|java|...",
  "aiTestGen.testTypes": ["unit", "integration", "security"],
  "aiTestGen.advanced.maxTestCases": 50,
  "aiTestGen.advanced.securityFocus": true
}
```

### Gmail Integration Settings
```json
{
  "aiTestGen.gmail.enabled": true,
  "aiTestGen.gmail.recipientEmail": "team@company.com",
  "aiTestGen.gmail.autoSend": false
}
```

## 🚨 Troubleshooting

### Gmail Authentication Issues
- **"Invalid credentials"**: Check app password is 16 characters
- **"Authentication failed"**: Ensure 2FA is enabled on Gmail
- **"API error"**: Verify Gmail API is enabled in Google Cloud

### Gemini AI Issues
- **"API key invalid"**: Check key starts with "AIza"
- **"Rate limit exceeded"**: Wait a few minutes, try again
- **"Model not found"**: Ensure you're using Gemini Pro model

### Email Sending Issues
- **"SMTP error"**: Check Gmail app password
- **"Connection refused"**: Check internet connection
- **"Authentication failed"**: Regenerate app password

## 📊 Features Overview

| Feature | Description | Status |
|---------|-------------|--------|
| 🔐 Gmail Auth | Secure authentication | ✅ Ready |
| 🤖 Gemini AI | Advanced test generation | ✅ Ready |
| 📧 Email Results | Send via Gmail | ✅ Ready |
| 🧪 Unit Tests | Multi-language support | ✅ Ready |
| 🛡️ Security Tests | Vulnerability detection | ✅ Ready |
| ♿ Accessibility | WCAG compliance | ✅ Ready |
| 📱 Multi-Platform | Web, mobile, API | ✅ Ready |
| 🎯 Edge Cases | AI-powered detection | ✅ Ready |

## 🆘 Support

- **GitHub Issues**: [Report bugs](https://github.com/ItsMarinkie/smart-qa-ai-test-generator/issues)
- **Documentation**: Check README.md
- **Email**: marinkie.pilusa@gmail.com

---

**Transform your QA process with AI-powered intelligence!** 🧠✨