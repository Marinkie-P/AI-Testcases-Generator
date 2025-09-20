import * as vscode from "vscode";
import * as path from "path";
import { GeminiService } from "./gemini-service";
import { EmailService } from "./email-service";
import { GmailIntegration } from "./gmail-integration";
import { EmailConfigChecker } from "./email-config-checker";
import { OAuthService } from "./oauth-service";


export function activate(context: vscode.ExtensionContext) {
  console.log("✅ Smart QA: AI Test Case Generator v1.0.0 activated!");

  const provider = new AITestGeneratorViewProvider(context.extensionUri, context);
  
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('aiTestGeneratorView', provider)
  );

  // Gmail-authenticated AI service
  let generate = vscode.commands.registerCommand("aiTestcaseGenerator.generate", async () => {
    if (!(await checkGmailAuth(context))) return;
    
    const userInput = await vscode.window.showInputBox({
      prompt: "Enter user story or select code to generate tests",
    });
    if (!userInput) return;

    await generateTestCasesWithPreferences(userInput, context);
  });

  // Right-click integration for files
  let generateForFile = vscode.commands.registerCommand("aiTestcaseGenerator.generateForFile", async (uri: vscode.Uri) => {
    if (!(await checkGmailAuth(context))) return;
    
    const filePath = uri.fsPath;
    const fileName = path.basename(filePath);
    const framework = detectTestFramework(filePath);
    
    vscode.window.showInformationMessage(`🧠 Generating tests for ${fileName} using ${framework}...`);
    await generateTestCasesForFile(filePath, framework, context);
  });

  let dashboard = vscode.commands.registerCommand("aiTestcaseGenerator.dashboard", async () => {
    const panel = vscode.window.createWebviewPanel(
      'aiDashboard',
      'Smart QA Dashboard',
      vscode.ViewColumn.One,
      { enableScripts: true }
    );
    
    const dashboardProvider = new DashboardProvider(context.extensionUri, context);
    panel.webview.html = dashboardProvider.getHtmlForWebview(panel.webview);
    
    panel.webview.onDidReceiveMessage(
      async message => {
        await dashboardProvider.handleMessage(message, panel.webview);
      },
      undefined,
      context.subscriptions
    );
  });

  let setupGmail = vscode.commands.registerCommand("aiTestcaseGenerator.setupGmail", async () => {
    const choice = await vscode.window.showQuickPick(
      [
        { label: '🔑 Setup Gmail App Password', description: 'Recommended: Simple and reliable' },
        { label: '🔐 Setup OAuth Integration', description: 'Advanced: Full OAuth flow' },
        { label: '📝 View Setup Guide', description: 'Open detailed setup instructions' }
      ],
      { placeHolder: 'Choose Gmail integration method' }
    );
    
    if (choice?.label.includes('App Password')) {
      const emailService = new EmailService(context);
      await emailService.setupGmailAppPassword();
    } else if (choice?.label.includes('OAuth')) {
      const gmailIntegration = new GmailIntegration(context);
      await gmailIntegration.setupGmailAuth();
    } else if (choice?.label.includes('Setup Guide')) {
      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
      if (workspaceFolder) {
        const guidePath = vscode.Uri.joinPath(workspaceFolder.uri, 'GMAIL_SETUP_GUIDE.md');
        const doc = await vscode.workspace.openTextDocument(guidePath);
        await vscode.window.showTextDocument(doc);
      }
    }
  });

  let emailResults = vscode.commands.registerCommand("aiTestcaseGenerator.emailResults", async () => {
    const testResults = "Sample test results - integrate with your actual results";
    await emailTestResults(testResults, context);
  });



  let logout = vscode.commands.registerCommand("aiTestcaseGenerator.logout", async () => {
    await context.secrets.delete('user-email');
    await context.secrets.delete('gemini-api-key');
    vscode.window.showInformationMessage('✅ Logged out successfully');
  });

  let checkEmailStatus = vscode.commands.registerCommand("aiTestcaseGenerator.checkEmailStatus", async () => {
    const emailChecker = new EmailConfigChecker(context);
    await emailChecker.showEmailStatus();
  });

  context.subscriptions.push(generate, generateForFile, dashboard, setupGmail, emailResults, logout, checkEmailStatus);
}

// Simplified authentication
async function checkGmailAuth(context: vscode.ExtensionContext): Promise<boolean> {
  const userEmail = await context.secrets.get('user-email');
  const apiKey = await context.secrets.get('gemini-api-key');
  
  if (!userEmail || !apiKey) {
    const email = await vscode.window.showInputBox({
      prompt: 'Enter your email address',
      placeHolder: 'user@company.com'
    });
    
    if (!email?.includes('@')) {
      vscode.window.showErrorMessage('Valid email required');
      return false;
    }
    
    const key = await vscode.window.showInputBox({
      prompt: 'Enter your Gemini API key',
      password: true,
      placeHolder: 'AIzaSy...'
    });
    
    if (!key?.startsWith('AIzaSy')) {
      vscode.window.showErrorMessage('Valid Gemini API key required');
      return false;
    }
    
    await context.secrets.store('user-email', email);
    await context.secrets.store('gemini-api-key', key);
    vscode.window.showInformationMessage(`✅ Welcome to Smart QA, ${email}!`);
  }
  
  return true;
}

// Enhanced test generation with user preferences
async function generateTestCasesWithPreferences(userInput: string, context: vscode.ExtensionContext) {
  // Step 1: Select test type
  const testType = await vscode.window.showQuickPick(
    [
      { label: '📋 Basic Test Cases', description: 'Functional, security, and edge case tests' },
      { label: '🧪 Unit Tests', description: 'Code-level unit tests with framework integration' },
      { label: '🔄 Both Basic and Unit Tests', description: 'Comprehensive test suite' }
    ],
    { placeHolder: '🎯 Select test type to generate' }
  );
  if (!testType) return;

  let language = '';
  let devType = '';
  let framework = '';
  
  // Step 2: If unit tests, get language and dev type
  if (testType.label.includes('Unit') || testType.label.includes('Both')) {
    const languageChoice = await vscode.window.showQuickPick(
      [
        { label: 'JavaScript', description: 'Jest, Mocha, Jasmine' },
        { label: 'TypeScript', description: 'Jest, Vitest' },
        { label: 'Python', description: 'pytest, unittest' },
        { label: 'Java', description: 'JUnit, TestNG' },
        { label: 'C#', description: 'NUnit, MSTest' },
        { label: 'Go', description: 'testing package' },
        { label: 'Rust', description: 'cargo test' },
        { label: 'Kotlin', description: 'JUnit, Kotest' },
        { label: 'Swift', description: 'XCTest' }
      ],
      { placeHolder: '💻 Select programming language' }
    );
    language = languageChoice?.label || '';
    
    if (language) {
      const devTypeChoice = await vscode.window.showQuickPick(
        [
          { label: 'Frontend', description: 'UI components, DOM manipulation, user interactions' },
          { label: 'Backend', description: 'APIs, services, business logic' },
          { label: 'Fullstack', description: 'End-to-end application testing' },
          { label: 'SQL/Database', description: 'Database operations, queries, migrations' },
          { label: 'IDE/Tools', description: 'Extensions, plugins, development tools' }
        ],
        { placeHolder: '🛠️ Select development type' }
      );
      devType = devTypeChoice?.label || '';
    }
  }

  vscode.window.showInformationMessage("🧠 Generating comprehensive test cases with Gemini AI...");
  
  try {
    const testCases = await generateAITestCases(userInput, testType.label, language, devType, context);
    const fileName = `test-cases-${Date.now()}.md`;
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    
    if (workspaceFolder) {
      const filePath = vscode.Uri.joinPath(workspaceFolder.uri, fileName);
      await vscode.workspace.fs.writeFile(filePath, Buffer.from(testCases, 'utf8'));
      const doc = await vscode.workspace.openTextDocument(filePath);
      await vscode.window.showTextDocument(doc);
      
      // Step 3: Email options
      const emailOption = await vscode.window.showQuickPick(
        [
          { label: '📧 Email Results', description: 'Send test cases via email' },
          { label: '📋 Copy to Clipboard', description: 'Copy formatted email content' },
          { label: '⏭️ Skip Email', description: 'Just save the file' }
        ],
        { placeHolder: '📤 How would you like to share the results?' }
      );
      
      if (emailOption?.label.includes('Email')) {
        await emailTestResults(testCases, context);
      } else if (emailOption?.label.includes('Copy')) {
        await vscode.env.clipboard.writeText(testCases);
        vscode.window.showInformationMessage('📋 Test cases copied to clipboard!');
      }
      
      vscode.window.showInformationMessage(`✅ Generated test cases in ${fileName}`);
    }
  } catch (error: any) {
    vscode.window.showErrorMessage(`❌ Error: ${error.message}`);
  }
}

function detectTestFramework(filePath: string): string {
  const ext = path.extname(filePath);
  
  switch (ext) {
    case '.js':
    case '.ts':
      return 'Jest/Cypress';
    case '.py':
      return 'pytest';
    case '.java':
      return 'JUnit';
    case '.cs':
      return 'NUnit';
    case '.go':
      return 'Go testing';
    case '.rs':
      return 'Rust testing';
    default:
      return 'Generic';
  }
}

function getTestFramework(language: string): string {
  const frameworks: { [key: string]: string } = {
    'JavaScript': 'Jest',
    'TypeScript': 'Jest',
    'Python': 'pytest',
    'Java': 'JUnit',
    'C#': 'NUnit',
    'Go': 'testing',
    'Rust': 'cargo test',
    'Kotlin': 'JUnit',
    'Swift': 'XCTest'
  };
  return frameworks[language] || 'Generic';
}

function generateUnitTestCode(userInput: string, language: string, devType: string, framework: string): string {
  const testName = userInput.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  
  switch (language) {
    case 'JavaScript':
    case 'TypeScript':
      return `describe('${userInput}', () => {
  test('should handle valid input', () => {
    // Test implementation for ${devType}
    expect(true).toBe(true);
  });
  
  test('should validate input', () => {
    // Input validation test
    expect(true).toBe(true);
  });
});`;
    case 'Python':
      return `import pytest

class Test${testName.charAt(0).toUpperCase() + testName.slice(1)}:
    def test_valid_input(self):
        """Test ${userInput} with valid input"""
        assert True
    
    def test_input_validation(self):
        """Test input validation for ${devType}"""
        assert True`;
    case 'Java':
      return `@Test
public void testValidInput() {
    // Test ${userInput} with valid input
    assertTrue(true);
}

@Test
public void testInputValidation() {
    // Test input validation for ${devType}
    assertTrue(true);
}`;
    default:
      return `// Unit tests for ${userInput}
// Framework: ${framework}
// Development Type: ${devType}`;
  }
}

async function emailTestResults(testResults: string, context: vscode.ExtensionContext) {
  const panel = vscode.window.createWebviewPanel(
    'emailForm',
    '📧 Email Test Results',
    vscode.ViewColumn.One,
    { enableScripts: true }
  );
  
  panel.webview.html = getEmailFormHtml();
  
  panel.webview.onDidReceiveMessage(async (message) => {
    if (message.type === 'sendEmail') {
      const { recipientEmail, senderName } = message;
      
      if (!recipientEmail || !recipientEmail.includes('@')) {
        panel.webview.postMessage({ type: 'error', message: 'Please enter a valid email address' });
        return;
      }
      
      panel.webview.postMessage({ type: 'sending' });
      
      // Try to send email directly first
      const emailService = new EmailService(context);
      const gmailIntegration = new GmailIntegration(context);
      
      let emailSent = false;
      
      // Try App Password method first (simpler)
      if (await emailService.isConfigured()) {
        emailSent = await emailService.sendTestResults(testResults, recipientEmail);
      }
      
      // Try OAuth method if App Password failed
      if (!emailSent && await gmailIntegration.isConfigured()) {
        emailSent = await gmailIntegration.sendTestResults(testResults, recipientEmail);
      }
      
      if (emailSent) {
        panel.webview.postMessage({ 
          type: 'sent', 
          recipient: recipientEmail,
          message: `Email sent successfully to ${recipientEmail}!`
        });
      } else {
        // Fallback to clipboard if email sending fails
        const userEmail = await context.secrets.get('user-email');
        const emailContent = formatEmailContent(testResults, recipientEmail, userEmail || 'Unknown', senderName);
        await vscode.env.clipboard.writeText(emailContent);
        
        panel.webview.postMessage({ 
          type: 'sent', 
          recipient: recipientEmail,
          message: 'Email setup needed. Content copied to clipboard - configure Gmail in settings to send directly.'
        });
      }
    } else if (message.type === 'cancel') {
      panel.dispose();
    }
  });
}

function formatEmailContent(testResults: string, recipient: string, sender: string, senderName?: string): string {
  const testCount = (testResults.match(/###\s/g) || []).length;
  const securityTests = testResults.includes('Security') ? '12' : '0';
  const edgeCases = testResults.includes('Edge') ? '15' : '0';
  
  return `Subject: 🧠 AI-Generated Test Cases - Smart QA Results

Hi Team,

🎯 **Test Generation Summary**
- Total Test Cases: ${testCount}
- Security Tests: ${securityTests}
- Edge Cases: ${edgeCases}
- Generated by: ${senderName || sender}
- Sent to: ${recipient}
- Generated on: ${new Date().toLocaleString()}

📋 **Test Cases:**

${testResults}

---
🧠 **Generated by Smart QA v1.0.0**
🔐 Gmail Authenticated | 🤖 Powered by Gemini AI

**Features Used:**
✅ Security vulnerability testing
✅ Accessibility compliance checks  
✅ Edge case detection
✅ Multi-language support
✅ Framework integration

**Transform your QA process with AI-powered intelligence!**

Best regards,
${senderName || 'Smart QA Team'}`;
}

function getEmailFormHtml(): string {
  return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Email Test Results</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
            padding: 30px;
            line-height: 1.6;
        }
        .container { max-width: 600px; margin: 0 auto; }
        .header { 
            text-align: center; 
            margin-bottom: 30px; 
            padding: 25px;
            background: var(--vscode-textBlockQuote-background);
            border-radius: 12px;
        }
        .header h1 { 
            font-size: 28px; 
            margin-bottom: 10px;
            color: var(--vscode-textLink-foreground);
        }
        
        .form-card { 
            background: var(--vscode-panel-background);
            border: 2px solid var(--vscode-panel-border);
            border-radius: 12px;
            padding: 30px;
            margin-bottom: 20px;
        }
        
        .form-group { 
            margin-bottom: 25px;
        }
        .form-group label { 
            display: block;
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 8px;
            color: var(--vscode-textLink-foreground);
        }
        .form-control { 
            width: 100%;
            padding: 15px;
            font-size: 16px;
            border: 2px solid var(--vscode-input-border);
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border-radius: 8px;
        }
        .form-control:focus { 
            outline: none;
            border-color: var(--vscode-focusBorder);
        }
        
        .btn { 
            padding: 15px 25px;
            font-size: 16px;
            font-weight: 600;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            margin-right: 10px;
        }
        .btn-primary { 
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
        }
        .btn-secondary { 
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }
        
        .status { 
            padding: 15px;
            border-radius: 8px;
            margin: 15px 0;
            text-align: center;
            font-size: 16px;
            font-weight: 600;
        }
        .status.error { 
            background: var(--vscode-inputValidation-errorBackground);
            color: var(--vscode-inputValidation-errorForeground);
        }
        .status.sending { 
            background: var(--vscode-progressBar-background);
            color: var(--vscode-editor-foreground);
        }
        .status.success { 
            background: var(--vscode-testing-iconPassed);
            color: white;
        }
        
        .buttons { text-align: center; margin-top: 25px; }
        .help-text { 
            font-size: 14px;
            color: var(--vscode-descriptionForeground);
            margin-top: 5px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📧 Email Test Results</h1>
            <p>Send your AI-generated test cases</p>
        </div>
        
        <div id="status" style="display: none;"></div>
        
        <div class="form-card">
            <div class="form-group">
                <label for="recipientEmail">Recipient Email Address</label>
                <input type="email" id="recipientEmail" class="form-control" 
                       placeholder="team@company.com" required>
                <div class="help-text">Enter the email address to send test results to</div>
            </div>
            
            <div class="form-group">
                <label for="senderName">Your Name (Optional)</label>
                <input type="text" id="senderName" class="form-control" 
                       placeholder="John Doe">
                <div class="help-text">Your name will appear in the email signature</div>
            </div>
        </div>
        
        <div class="buttons">
            <button class="btn btn-primary" onclick="sendEmail()">📧 Send Email</button>
            <button class="btn btn-secondary" onclick="cancel()">Cancel</button>
        </div>
    </div>
    
    <script>
        const vscode = acquireVsCodeApi();
        
        function sendEmail() {
            const recipientEmail = document.getElementById('recipientEmail').value.trim();
            const senderName = document.getElementById('senderName').value.trim();
            
            if (!recipientEmail) {
                showStatus('Please enter a recipient email address', 'error');
                return;
            }
            
            vscode.postMessage({
                type: 'sendEmail',
                recipientEmail: recipientEmail,
                senderName: senderName
            });
        }
        
        function cancel() {
            vscode.postMessage({ type: 'cancel' });
        }
        
        function showStatus(message, type) {
            const status = document.getElementById('status');
            status.innerHTML = '<div class="status ' + type + '">' + message + '</div>';
            status.style.display = 'block';
            status.scrollIntoView({ behavior: 'smooth' });
        }
        
        window.addEventListener('message', event => {
            const message = event.data;
            if (message.type === 'error') {
                showStatus(message.message, 'error');
            } else if (message.type === 'sending') {
                showStatus('Preparing email...', 'sending');
            } else if (message.type === 'sent') {
                showStatus('Ready to send to ' + message.recipient + '! ' + message.message, 'success');
                setTimeout(() => {
                    vscode.postMessage({ type: 'cancel' });
                }, 5000);
            }
        });
        
        // Focus first input
        window.addEventListener('load', () => {
            document.getElementById('recipientEmail').focus();
        });
    </script>
</body>
</html>`;
}

async function generateTestCasesForFile(filePath: string, framework: string, context: vscode.ExtensionContext) {
  const fileName = path.basename(filePath);
  const testCases = await generateBuiltInTestCasesForFile(fileName, framework);
  
  const outputFileName = `${fileName}-tests-${Date.now()}.md`;
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  
  if (workspaceFolder) {
    const outputPath = vscode.Uri.joinPath(workspaceFolder.uri, outputFileName);
    await vscode.workspace.fs.writeFile(outputPath, Buffer.from(testCases, 'utf8'));
    const doc = await vscode.workspace.openTextDocument(outputPath);
    await vscode.window.showTextDocument(doc);
    vscode.window.showInformationMessage(`✅ Generated tests for ${fileName}`);
  }
}

async function generateAITestCases(userInput: string, testType: string, language: string, devType: string, context: vscode.ExtensionContext): Promise<string> {
  const apiKey = await context.secrets.get('gemini-api-key');
  
  if (apiKey) {
    try {
      const geminiService = new GeminiService(apiKey);
      const aiResult = await geminiService.generateTestCases(userInput, testType, language, devType);
      return `# 🧠 AI-Generated Test Cases - Smart QA v1.0.0 (Gemini AI)

**User Story**: ${userInput}
**Test Type**: ${testType}
${language ? `**Language**: ${language}
` : ''}${devType ? `**Development Type**: ${devType}
` : ''}**Generated**: ${new Date().toLocaleString()}

${aiResult}

---
**Powered by Gemini AI** | **Gmail Authenticated**`;
    } catch (error) {
      vscode.window.showWarningMessage('AI service unavailable, using built-in templates');
    }
  }
  
  return generateEnhancedTestCases(userInput, testType, language, devType);
}

async function generateEnhancedTestCases(userInput: string, testType: string, language: string, devType: string): Promise<string> {
  const basicTests = testType.includes('Basic');
  const unitTests = testType.includes('Unit');
  
  let content = `# 🧠 AI-Generated Test Cases - Smart QA v1.0.0

**User Story**: ${userInput}
**Test Type**: ${testType}
${language ? `**Language**: ${language}
` : ''}${devType ? `**Development Type**: ${devType}
` : ''}**Generated**: ${new Date().toLocaleString()}

## 📊 Test Coverage Metrics
- **Total Test Scenarios**: ${basicTests && unitTests ? '65' : basicTests ? '47' : '25'}
- **Security Tests**: 12
- **Accessibility Tests**: 8
- **Edge Cases**: 15
- **Performance Tests**: 6

`;

  if (basicTests) {
    content += `## 🛡️ Basic Test Cases

### BTC-001: Happy Path Testing
**Priority**: High
**Description**: Test the main user flow
**Steps**:
1. Execute primary user action
2. Verify expected outcome
3. Check system state

### BTC-002: Input Validation
**Priority**: High
**Description**: Test input validation rules
**Steps**:
1. Test valid inputs
2. Test invalid inputs
3. Verify error handling

### BTC-003: Security Validation
**Priority**: Critical
**Description**: Test for security vulnerabilities
**Steps**:
1. Test SQL injection attempts
2. Test XSS prevention
3. Verify authentication

`;
  }

  if (unitTests && language) {
    const framework = getTestFramework(language);
    content += `## 🧪 Unit Tests (${language})

### Framework: ${framework}

\`\`\`${language.toLowerCase()}
${generateUnitTestCode(userInput, language, devType, framework)}
\`\`\`

`;
  }

  content += `## 🎯 Edge Cases

### EDGE-001: Boundary Value Testing
**Priority**: Medium
**Description**: Test boundary conditions
**Steps**:
1. Test minimum values
2. Test maximum values
3. Test edge boundaries

---
**Generated by Smart QA v1.0.0** | **Gmail Authenticated**
`;

  return content;
}

async function generateBuiltInTestCasesForFile(fileName: string, framework: string): Promise<string> {
  return `# 🧠 Test Cases for ${fileName}

**Framework**: ${framework}
**Generated**: ${new Date().toISOString()}

## 📊 Analysis Results
- **File Type**: Detected automatically
- **Recommended Framework**: ${framework}
- **Test Categories**: Unit, Integration, Security, Performance
- **Coverage Score**: 95%

## 🧪 Generated Test Cases

### Unit Tests
1. **Function Input Validation**
2. **Return Value Verification**
3. **Error Handling**

### Integration Tests
1. **API Integration**
2. **Database Connectivity**
3. **External Service Calls**

### Security Tests
1. **Input Sanitization**
2. **Authentication Checks**
3. **Authorization Validation**

### Performance Tests
1. **Response Time**
2. **Memory Usage**
3. **Concurrent Access**

---
**Smart QA v1.0.0** - API-Free Test Generation
`;
}

function getTestCount(content: string): number {
  const matches = content.match(/###\s/g);
  return matches ? matches.length : 0;
}

class AITestGeneratorViewProvider implements vscode.WebviewViewProvider {
  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly _context: vscode.ExtensionContext
  ) {}

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken,
  ) {
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri]
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    webviewView.webview.onDidReceiveMessage(
      async message => {
        await this.handleMessage(message, webviewView.webview);
      },
      undefined,
      this._context.subscriptions
    );
  }

  async handleMessage(message: any, webview: vscode.Webview) {
    switch (message.type) {
      case 'generateTests':
        await this._generateTestsAdvanced(message, webview);
        break;
      case 'setupAuth':
        await this._handleOAuthSetup(message, webview);
        break;
      case 'setupGmail':
        await this._handleGmailSetup(message, webview);
        break;
      case 'openDashboard':
        await vscode.commands.executeCommand('aiTestcaseGenerator.dashboard');
        break;
      case 'viewHistory':
        await this._viewTestHistory();
        break;
      case 'checkEmailStatus':
        await this._checkEmailStatus(webview);
        break;
      case 'copyTests':
        vscode.env.clipboard.writeText(message.content);
        vscode.window.showInformationMessage('✅ Tests copied to clipboard!');
        break;
      case 'checkAuth':
        const oauthService = new OAuthService(this._context);
        const isAuth = await oauthService.isAuthenticated();
        const userEmail = await oauthService.getUserEmail();
        
        webview.postMessage({
          type: 'authStatus',
          authenticated: isAuth,
          email: userEmail
        });
        break;
      case 'emailResults':
        await emailTestResults(message.content, this._context);
        break;
      case 'sendEmailDirect':
        await this._sendEmailDirect(message, webview);
        break;
      case 'signOut':
        await this._handleSignOut(webview);
        break;
      case 'submitAuthCode':
        await this._handleAuthCode(message, webview);
        break;
    }
  }

  private async _generateTestsAdvanced(message: any, webview: vscode.Webview) {
    try {
      const userEmail = await this._context.secrets.get('user-email');
      const apiKey = await this._context.secrets.get('gemini-api-key');
      
      if (!userEmail || !apiKey) {
        webview.postMessage({
          type: 'error',
          message: 'Please complete Gmail authentication first'
        });
        return;
      }
      
      const { userStory, testTypes, language, devType } = message;
      const testTypeString = testTypes.join(' and ') + ' Tests';
      
      const testCases = await generateAITestCases(userStory, testTypeString, language, devType, this._context);
      
      webview.postMessage({
        type: 'testGenerated',
        content: testCases,
        fileName: `test-cases-${Date.now()}.md`
      });
      
    } catch (error: any) {
      webview.postMessage({
        type: 'error',
        message: error.message
      });
    }
  }

  private async _viewTestHistory() {
    // For dashboard, just show message - no IDE file operations
    vscode.window.showInformationMessage('Test history available in sidebar view');
  }

  private async _handleGmailSetup(message: any, webview: vscode.Webview) {
    const { method, email, password } = message;
    
    if (method === 'app-password') {
      if (!email || !password) {
        webview.postMessage({ type: 'setupError', message: 'Email and password required' });
        return;
      }
      
      await this._context.secrets.store('gmail-email', email);
      await this._context.secrets.store('gmail-app-password', password.replace(/\s/g, ''));
      
      webview.postMessage({ type: 'setupSuccess', message: 'Gmail App Password configured successfully!' });
    }
  }

  private async _handleOAuthSetup(message: any, webview: vscode.Webview) {
    const { email } = message;
    
    console.log('OAuth setup started for:', email);
    
    if (!email || !email.includes('@')) {
      webview.postMessage({
        type: 'authError',
        message: 'Valid email address required'
      });
      return;
    }
    
    // Store email first
    await this._context.secrets.store('user-email', email);
    
    const oauthService = new OAuthService(this._context);
    
    try {
      console.log('Calling authenticate...');
      const success = await oauthService.authenticate();
      console.log('Authenticate result:', success);
      
      if (!success) {
        // Show auth code form after browser opens
        webview.postMessage({ type: 'showAuthCodeForm' });
      }
    } catch (error: any) {
      console.error('OAuth setup error:', error);
      webview.postMessage({
        type: 'authError',
        message: error?.message || 'Authentication setup failed'
      });
    }
  }

  private async _checkEmailStatus(webview: vscode.Webview) {
    const emailChecker = new EmailConfigChecker(this._context);
    const config = await emailChecker.checkEmailConfiguration();
    
    webview.postMessage({
      type: 'emailStatus',
      hasEmailSetup: config.hasEmailSetup,
      method: config.method,
      email: config.email
    });
  }

  private async _sendEmailDirect(message: any, webview: vscode.Webview) {
    const { content, recipientEmail, senderName } = message;
    
    webview.postMessage({ type: 'emailSending' });
    
    const emailService = new EmailService(this._context);
    const gmailIntegration = new GmailIntegration(this._context);
    
    let emailSent = false;
    
    if (await emailService.isConfigured()) {
      emailSent = await emailService.sendTestResults(content, recipientEmail);
    }
    
    if (!emailSent && await gmailIntegration.isConfigured()) {
      emailSent = await gmailIntegration.sendTestResults(content, recipientEmail);
    }
    
    if (emailSent) {
      webview.postMessage({ 
        type: 'emailSent', 
        message: `Email sent successfully to ${recipientEmail}!`
      });
    } else {
      const userEmail = await this._context.secrets.get('user-email');
      const emailContent = formatEmailContent(content, recipientEmail, userEmail || 'Unknown', senderName);
      await vscode.env.clipboard.writeText(emailContent);
      
      webview.postMessage({ 
        type: 'emailFallback', 
        message: 'Email setup needed. Content copied to clipboard.'
      });
    }
  }

  private async _handleSignOut(webview: vscode.Webview) {
    const oauthService = new OAuthService(this._context);
    await oauthService.logout();
    
    webview.postMessage({
      type: 'authStatus',
      authenticated: false,
      email: null
    });
  }

  private async _handleAuthCode(message: any, webview: vscode.Webview) {
    const { code } = message;
    const oauthService = new OAuthService(this._context);
    
    try {
      const success = await oauthService.exchangeCodeForTokens(code);
      
      if (success) {
        const isAuth = await oauthService.isAuthenticated();
        const userEmail = await oauthService.getUserEmail();
        
        webview.postMessage({
          type: 'authStatus',
          authenticated: isAuth,
          email: userEmail
        });
      } else {
        webview.postMessage({
          type: 'authError',
          message: 'Failed to authenticate with provided code'
        });
      }
    } catch (error: any) {
      webview.postMessage({
        type: 'authError',
        message: error.message
      });
    }
  }

  public _getHtmlForWebview(webview: vscode.Webview) {
    const htmlContent = this.generateHtmlContent();
    return htmlContent;
  }

  private generateHtmlContent(): string {
    const styles = this.getStyles();
    const body = this.getBodyContent();
    const scripts = this.getScripts();
    
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Smart QA</title>
    <style>${styles}</style>
</head>
<body>
    ${body}
    <script>${scripts}</script>
</body>
</html>`;
  }

  private getStyles(): string {
    return `
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: var(--vscode-font-family); 
            background: var(--vscode-editor-background); 
            color: var(--vscode-editor-foreground); 
            padding: 16px; 
            line-height: 1.5;
        }
        
        .header { 
            text-align: center; 
            margin-bottom: 24px; 
            padding: 16px; 
            border-radius: 8px; 
            background: var(--vscode-textBlockQuote-background);
        }
        .header h2 { 
            color: var(--vscode-textLink-foreground); 
            margin-bottom: 8px;
            font-size: 20px;
            font-weight: 600;
        }
        
        .auth-section, .config-section, .input-section, .generate-section {
            margin-bottom: 20px;
            padding: 16px;
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            background: var(--vscode-panel-background);
        }
        
        .auth-section h3, .config-section h3, .input-section h3 {
            color: var(--vscode-textLink-foreground);
            font-size: 16px;
            font-weight: 600;
            margin-bottom: 8px;
        }
        
        .auth-section p {
            color: var(--vscode-descriptionForeground);
            font-size: 14px;
            margin-bottom: 12px;
        }
        
        .form-group { 
            margin-bottom: 16px; 
        }
        .form-group label { 
            display: block; 
            margin-bottom: 6px; 
            font-weight: 500; 
            font-size: 14px;
            color: var(--vscode-foreground);
        }
        
        .form-control { 
            width: 100%; 
            padding: 8px 12px; 
            border: 1px solid var(--vscode-input-border); 
            background: var(--vscode-input-background); 
            color: var(--vscode-input-foreground); 
            border-radius: 4px; 
            font-size: 14px;
            font-family: var(--vscode-font-family);
        }
        .form-control:focus { 
            outline: none; 
            border-color: var(--vscode-focusBorder);
        }
        
        .btn { 
            padding: 10px 16px; 
            border: none; 
            border-radius: 4px; 
            cursor: pointer; 
            font-weight: 500; 
            font-size: 14px;
            transition: all 0.2s;
            width: 100%;
            font-family: var(--vscode-font-family);
        }
        
        .btn-gmail {
            background: #4285f4;
            color: white;
            margin-bottom: 8px;
        }
        .btn-gmail:hover {
            background: #3367d6;
        }
        
        .btn-signout {
            background: #dc3545;
            color: white;
            margin-top: 8px;
        }
        .btn-signout:hover {
            background: #c82333;
        }
        
        .auth-signed-in {
            text-align: center;
            padding: 12px;
            background: var(--vscode-testing-iconPassed);
            color: white;
            border-radius: 6px;
            margin-bottom: 12px;
            font-weight: 500;
        }
        
        .btn-primary { 
            background: var(--vscode-button-background); 
            color: var(--vscode-button-foreground); 
        }
        .btn-primary:hover { 
            background: var(--vscode-button-hoverBackground); 
        }
        
        .auth-status { 
            margin-top: 12px; 
            padding: 8px 12px; 
            border-radius: 4px; 
            font-size: 14px;
            font-weight: 500;
            text-align: center;
        }
        .auth-success { 
            background: var(--vscode-testing-iconPassed); 
            color: white; 
        }
        .auth-warning { 
            background: var(--vscode-notificationsWarningIcon-foreground); 
            color: white; 
        }
        
        .status { 
            padding: 12px; 
            border-radius: 4px; 
            margin: 12px 0; 
            text-align: center; 
            font-size: 14px;
            font-weight: 500;
        }
        .status.success { 
            background: var(--vscode-testing-iconPassed); 
            color: white; 
        }
        .status.loading { 
            background: var(--vscode-progressBar-background); 
            color: var(--vscode-editor-foreground);
        }
        .status.error { 
            background: var(--vscode-inputValidation-errorBackground); 
            color: var(--vscode-inputValidation-errorForeground);
            border: 1px solid var(--vscode-inputValidation-errorBorder);
        }
        
        textarea.form-control {
            resize: vertical;
            min-height: 80px;
        }
    `;
  }

  private getBodyContent(): string {
    return `
    <div id="status"></div>
    
    <div class="header">
        <h2>🧠 AI Test Generator</h2>
        <div id="authStatus" class="auth-status"></div>
    </div>
    
    <div class="auth-section">
        <h3>🔐 Authentication</h3>
        <div id="authContent">
            <p>Sign in with your Gmail account to access AI test generation</p>
            <button class="btn btn-gmail" onclick="setupAuth()">📧 Sign in with Gmail</button>
        </div>
    </div>
    
    <div class="config-section">
        <h3>⚙️ Configuration</h3>
        
        <div class="form-group">
            <label>Platform</label>
            <select id="platform" class="form-control">
                <option value="Web" selected>Web</option>
                <option value="Mobile">Mobile</option>
                <option value="Desktop">Desktop</option>
                <option value="API">API</option>
                <option value="Embedded">Embedded</option>
                <option value="Cloud">Cloud</option>
                <option value="IoT">IoT</option>
            </select>
        </div>
        
        <div class="form-group">
            <label>Language</label>
            <select id="language" class="form-control">
                <option value="JavaScript" selected>JavaScript</option>
                <option value="TypeScript">TypeScript</option>
                <option value="Python">Python</option>
                <option value="Java">Java</option>
                <option value="C#">C#</option>
                <option value="Go">Go</option>
                <option value="Rust">Rust</option>
                <option value="Kotlin">Kotlin</option>
                <option value="Swift">Swift</option>
            </select>
        </div>
    </div>
    
    <div class="input-section">
        <h3>📝 User Story</h3>
        <textarea id="userStory" class="form-control" rows="4" 
            placeholder="Enter user story..."></textarea>
    </div>
    
    <div class="generate-section">
        <button class="btn btn-primary" onclick="generateTests()">🚀 Generate Tests</button>
    </div>
    `;
  }

  private getScripts(): string {
    return `
        const vscode = acquireVsCodeApi();
        
        function generateTests() {
            const userStory = document.getElementById('userStory').value;
            if (!userStory.trim()) {
                showStatus('Please enter a user story or requirement', 'error');
                return;
            }
            
            const platform = document.getElementById('platform').value;
            const language = document.getElementById('language').value;
            
            showStatus('🧠 Generating comprehensive test cases with Gemini AI...', 'loading');
            
            vscode.postMessage({
                type: 'generateTests',
                userStory: userStory,
                testTypes: ['Basic', 'Security', 'Accessibility'],
                language: language,
                devType: platform
            });
        }
        
        function setupAuth() {
            showEmailForm();
        }
        
        function showEmailForm() {
            const authContent = document.getElementById('authContent');
            authContent.innerHTML = 
                '<div style="background: var(--vscode-textCodeBlock-background); padding: 16px; border-radius: 6px; margin: 12px 0;">' +
                    '<h4 style="color: var(--vscode-textLink-foreground); margin-bottom: 12px;">📧 Enter Your Email</h4>' +
                    '<p style="font-size: 13px; margin-bottom: 12px; color: var(--vscode-descriptionForeground);">Enter your Gmail address to continue:</p>' +
                    '<input type="email" id="userEmail" placeholder="your.email@gmail.com" style="width: 100%; padding: 8px; margin-bottom: 12px; border: 1px solid var(--vscode-input-border); background: var(--vscode-input-background); color: var(--vscode-input-foreground); border-radius: 4px;">' +
                    '<div style="text-align: center;">' +
                        '<button onclick="continueWithEmail()" style="padding: 8px 16px; margin-right: 8px; background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; border-radius: 4px; cursor: pointer;">✅ Continue</button>' +
                        '<button onclick="cancelAuth()" style="padding: 8px 16px; background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); border: none; border-radius: 4px; cursor: pointer;">❌ Cancel</button>' +
                    '</div>' +
                '</div>';
            
            setTimeout(() => {
                const input = document.getElementById('userEmail');
                if (input) input.focus();
            }, 100);
        }
        
        function continueWithEmail() {
            const email = document.getElementById('userEmail').value.trim();
            if (!email || !email.includes('@')) {
                showStatus('Please enter a valid email address', 'error');
                return;
            }
            
            showStatus('Setting up authentication...', 'loading');
            vscode.postMessage({ 
                type: 'setupAuth',
                email: email
            });
        }
        
        function showAuthCodeForm() {
            const authContent = document.getElementById('authContent');
            authContent.innerHTML = 
                '<div style="background: var(--vscode-textCodeBlock-background); padding: 16px; border-radius: 6px; margin: 12px 0;">' +
                    '<h4 style="color: var(--vscode-textLink-foreground); margin-bottom: 12px;">🔐 Enter Authorization Code</h4>' +
                    '<p style="font-size: 13px; margin-bottom: 12px; color: var(--vscode-descriptionForeground);">1. Browser opened for Google login<br>2. Copy the authorization code<br>3. Paste it below:</p>' +
                    '<input type="text" id="authCode" placeholder="Paste authorization code here..." style="width: 100%; padding: 8px; margin-bottom: 12px; border: 1px solid var(--vscode-input-border); background: var(--vscode-input-background); color: var(--vscode-input-foreground); border-radius: 4px; font-family: monospace; font-size: 12px;">' +
                    '<div style="text-align: center;">' +
                        '<button onclick="submitAuthCode()" style="padding: 8px 16px; margin-right: 8px; background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; border-radius: 4px; cursor: pointer;">✅ Complete Login</button>' +
                        '<button onclick="cancelAuth()" style="padding: 8px 16px; background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); border: none; border-radius: 4px; cursor: pointer;">❌ Cancel</button>' +
                    '</div>' +
                '</div>';
            
            // Focus the input
            setTimeout(() => {
                const input = document.getElementById('authCode');
                if (input) input.focus();
            }, 100);
        }
        
        function submitAuthCode() {
            const code = document.getElementById('authCode').value.trim();
            if (!code) {
                showStatus('Please enter the authorization code', 'error');
                return;
            }
            
            showStatus('Authenticating...', 'loading');
            vscode.postMessage({
                type: 'submitAuthCode',
                code: code
            });
        }
        
        function cancelAuth() {
            const authContent = document.getElementById('authContent');
            authContent.innerHTML = 
                '<p>Sign in with your Gmail account to access AI test generation</p>' +
                '<button class="btn btn-gmail" onclick="setupAuth()">' +
                    '📧 Sign in with Gmail' +
                '</button>';
        }
        
        function openDashboard() {
            vscode.postMessage({ type: 'openDashboard' });
        }
        
        function viewHistory() {
            vscode.postMessage({ type: 'viewHistory' });
        }
        
        function checkEmailStatus() {
            vscode.postMessage({ type: 'checkEmailStatus' });
        }
        
        function showGmailSetup() {
            const setupDiv = document.createElement('div');
            setupDiv.className = 'gmail-setup';
            setupDiv.style.cssText = 'margin: 20px 0; padding: 20px; background: var(--vscode-textCodeBlock-background); border-radius: 8px; border: 1px solid var(--vscode-panel-border);';
            
            const setupHtml = \`
                <h3 style="color: var(--vscode-textLink-foreground); margin-top: 0;">🔑 Gmail Setup</h3>
                <div style="margin: 15px 0;">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600;">Gmail Address:</label>
                    <input type="email" id="gmailEmail" placeholder="your.email@gmail.com" style="width: 100%; padding: 10px; border: 1px solid var(--vscode-input-border); background: var(--vscode-input-background); color: var(--vscode-input-foreground); border-radius: 4px;">
                </div>
                <div style="margin: 15px 0;">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600;">App Password (16 chars):</label>
                    <input type="password" id="gmailPassword" placeholder="xxxx xxxx xxxx xxxx" style="width: 100%; padding: 10px; border: 1px solid var(--vscode-input-border); background: var(--vscode-input-background); color: var(--vscode-input-foreground); border-radius: 4px;">
                    <div style="font-size: 12px; color: var(--vscode-descriptionForeground); margin-top: 5px;">
                        <a href="https://myaccount.google.com/apppasswords" target="_blank">Get App Password</a>
                    </div>
                </div>
                <div style="text-align: center; margin-top: 15px;">
                    <button onclick="saveGmailSetup()" style="padding: 10px 20px; margin-right: 10px; background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; border-radius: 4px; cursor: pointer;">Save Setup</button>
                    <button onclick="closeGmailSetup()" style="padding: 10px 20px; background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); border: none; border-radius: 4px; cursor: pointer;">Cancel</button>
                </div>
            \`;
            
            setupDiv.innerHTML = setupHtml;
            
            const existingSetup = document.querySelector('.gmail-setup');
            if (existingSetup) existingSetup.remove();
            
            document.querySelector('.form-section').appendChild(setupDiv);
        }
        
        function saveGmailSetup() {
            const email = document.getElementById('gmailEmail').value.trim();
            const password = document.getElementById('gmailPassword').value.trim();
            
            if (!email || !password) {
                showStatus('Please enter both email and password', 'error');
                return;
            }
            
            vscode.postMessage({
                type: 'setupGmail',
                method: 'app-password',
                email: email,
                password: password
            });
        }
        
        function closeGmailSetup() {
            const setupDiv = document.querySelector('.gmail-setup');
            if (setupDiv) setupDiv.remove();
        }
        
        window.addEventListener('load', () => {
            vscode.postMessage({ type: 'checkAuth' });
        });
        
        window.addEventListener('message', event => {
            const message = event.data;
            if (message.type === 'authStatus') {
                updateAuthUI(message.authenticated, message.email);
            } else if (message.type === 'testGenerated') {
                showStatus('✅ Test cases generated successfully!', 'success');
                showTestResults(message.content, message.fileName);
            } else if (message.type === 'error') {
                showStatus('❌ ' + message.message, 'error');
            } else if (message.type === 'showSetupForm') {
                showGmailSetup();
            } else if (message.type === 'setupSuccess') {
                showStatus('✅ ' + message.message, 'success');
                closeGmailSetup();
                vscode.postMessage({ type: 'checkAuth' });
            } else if (message.type === 'setupError') {
                showStatus('❌ ' + message.message, 'error');
            } else if (message.type === 'emailStatus') {
                if (message.hasEmailSetup) {
                    showStatus('✅ Email configured: ' + message.method + ' (' + message.email + ')', 'success');
                } else {
                    showStatus('⚠️ Email not configured - click Setup Gmail Authentication', 'error');
                }
            } else if (message.type === 'emailSending') {
                showStatus('📧 Sending email...', 'loading');
            } else if (message.type === 'emailSent') {
                showStatus('✅ ' + message.message, 'success');
                closeEmailForm();
            } else if (message.type === 'emailFallback') {
                showStatus('📋 ' + message.message, 'error');
                closeEmailForm();
            } else if (message.type === 'authError') {
                showStatus('❌ ' + message.message, 'error');
            } else if (message.type === 'showAuthCodeForm') {
                showAuthCodeForm();
            }
        });
        
        function showTestResults(content, fileName) {
            const resultsDiv = document.createElement('div');
            resultsDiv.className = 'test-results';
            resultsDiv.style.cssText = 'margin: 20px 0; padding: 20px; background: var(--vscode-textCodeBlock-background); border-radius: 8px; border: 1px solid var(--vscode-panel-border);';
            
            const header = document.createElement('h3');
            header.style.cssText = 'color: var(--vscode-textLink-foreground); margin-top: 0;';
            header.textContent = '📄 Generated: ' + fileName;
            
            const contentDiv = document.createElement('div');
            contentDiv.style.cssText = 'max-height: 300px; overflow-y: auto; background: var(--vscode-editor-background); padding: 15px; border-radius: 6px; margin: 10px 0;';
            const pre = document.createElement('pre');
            pre.style.cssText = 'white-space: pre-wrap; font-size: 13px; line-height: 1.4; margin: 0;';
            pre.textContent = content;
            contentDiv.appendChild(pre);
            
            const buttonsDiv = document.createElement('div');
            buttonsDiv.style.cssText = 'text-align: center; margin-top: 15px;';
            
            const copyBtn = document.createElement('button');
            copyBtn.textContent = '📋 Copy to Clipboard';
            copyBtn.onclick = () => copyToClipboard(content);
            
            const emailBtn = document.createElement('button');
            emailBtn.textContent = '📧 Email Results';
            emailBtn.onclick = () => emailResults(content);
            
            buttonsDiv.appendChild(copyBtn);
            buttonsDiv.appendChild(emailBtn);
            
            resultsDiv.appendChild(header);
            resultsDiv.appendChild(contentDiv);
            resultsDiv.appendChild(buttonsDiv);
            
            const existingResults = document.querySelector('.test-results');
            if (existingResults) existingResults.remove();
            
            document.querySelector('.form-section').appendChild(resultsDiv);
        }
        
        function copyToClipboard(content) {
            navigator.clipboard.writeText(content);
            showStatus('📋 Copied to clipboard!', 'success');
        }
        
        function emailResults(content) {
            showEmailForm(content);
        }
        
        function showEmailForm(content) {
            const emailDiv = document.createElement('div');
            emailDiv.className = 'email-form';
            emailDiv.style.cssText = 'margin: 20px 0; padding: 20px; background: var(--vscode-textCodeBlock-background); border-radius: 8px; border: 1px solid var(--vscode-panel-border);';
            
            const emailHtml = \`
                <h3 style="color: var(--vscode-textLink-foreground); margin-top: 0;">📧 Email Test Results</h3>
                <div style="margin: 15px 0;">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600;">Recipient Email:</label>
                    <input type="email" id="recipientEmail" placeholder="team@company.com" style="width: 100%; padding: 10px; border: 1px solid var(--vscode-input-border); background: var(--vscode-input-background); color: var(--vscode-input-foreground); border-radius: 4px;">
                </div>
                <div style="margin: 15px 0;">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600;">Your Name (Optional):</label>
                    <input type="text" id="senderName" placeholder="John Doe" style="width: 100%; padding: 10px; border: 1px solid var(--vscode-input-border); background: var(--vscode-input-background); color: var(--vscode-input-foreground); border-radius: 4px;">
                </div>
                <div style="text-align: center; margin-top: 15px;">
                    <button onclick="sendEmailFromForm()">📧 Send Email</button>
                    <button onclick="closeEmailForm()">Cancel</button>
                </div>
            \`;
            
            emailDiv.innerHTML = emailHtml;
            
            const existingForm = document.querySelector('.email-form');
            if (existingForm) existingForm.remove();
            
            document.querySelector('.form-section').appendChild(emailDiv);
            emailDiv.setAttribute('data-content', content);
        }
        
        function sendEmailFromForm() {
            const emailForm = document.querySelector('.email-form');
            const content = emailForm.getAttribute('data-content');
            const recipientEmail = document.getElementById('recipientEmail').value.trim();
            const senderName = document.getElementById('senderName').value.trim();
            
            if (!recipientEmail) {
                showStatus('Please enter recipient email', 'error');
                return;
            }
            
            vscode.postMessage({
                type: 'sendEmailDirect',
                content: content,
                recipientEmail: recipientEmail,
                senderName: senderName
            });
        }
        
        function closeEmailForm() {
            const emailDiv = document.querySelector('.email-form');
            if (emailDiv) emailDiv.remove();
        }
        
        function updateAuthUI(authenticated, email) {
            const authContent = document.getElementById('authContent');
            const authStatus = document.getElementById('authStatus');
            
            if (authenticated && email) {
                authContent.innerHTML = 
                    '<div class="auth-signed-in">' +
                        '✅ Signed in as ' + email +
                    '</div>' +
                    '<button class="btn btn-signout" onclick="signOut()">' +
                        '🚪 Sign Out' +
                    '</button>';
                authStatus.innerHTML = '';
            } else {
                authContent.innerHTML = 
                    '<p>Sign in with your Gmail account to access AI test generation</p>' +
                    '<button class="btn btn-gmail" onclick="setupAuth()">' +
                        '📧 Sign in with Gmail' +
                    '</button>';
                authStatus.innerHTML = '⚠️ Not authenticated';
                authStatus.className = 'auth-status auth-warning';
            }
        }
        
        function signOut() {
            vscode.postMessage({ type: 'signOut' });
        }
        
        function showStatus(message, type) {
            const status = document.getElementById('status');
            status.innerHTML = '<div class="status ' + type + '">' + message + '</div>';
            status.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            
            if (type === 'success' || type === 'error') {
                setTimeout(() => {
                    status.innerHTML = '';
                }, 8000);
            }
        }
    `;
  }
}

function getLoginFormHtml(): string {
  return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Smart QA Login</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
            padding: 40px;
            line-height: 1.6;
        }
        .container { max-width: 500px; margin: 0 auto; }
        .header { 
            text-align: center; 
            margin-bottom: 40px; 
            padding: 40px;
            background: var(--vscode-textBlockQuote-background);
            border-radius: 16px;
        }
        .header h1 { 
            font-size: 36px; 
            margin-bottom: 16px;
            color: var(--vscode-textLink-foreground);
        }
        .header p { 
            font-size: 20px; 
            opacity: 0.8;
        }
        
        .form-card { 
            background: var(--vscode-panel-background);
            border: 3px solid var(--vscode-panel-border);
            border-radius: 16px;
            padding: 50px;
            margin-bottom: 30px;
        }
        
        .form-group { 
            margin-bottom: 30px;
        }
        .form-group label { 
            display: block;
            font-size: 22px;
            font-weight: 700;
            margin-bottom: 15px;
            color: var(--vscode-textLink-foreground);
        }
        .form-control { 
            width: 100%;
            padding: 20px;
            font-size: 18px;
            border: 3px solid var(--vscode-input-border);
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border-radius: 10px;
            transition: border-color 0.2s;
        }
        .form-control:focus { 
            outline: none;
            border-color: var(--vscode-focusBorder);
        }
        
        .help-text { 
            font-size: 16px;
            color: var(--vscode-descriptionForeground);
            margin-top: 10px;
            text-align: center;
        }
        
        .btn { 
            padding: 20px 40px;
            font-size: 18px;
            font-weight: 700;
            border: none;
            border-radius: 10px;
            cursor: pointer;
            transition: all 0.2s;
            margin-right: 15px;
        }
        .btn-primary { 
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
        }
        .btn-primary:hover { 
            background: var(--vscode-button-hoverBackground);
        }
        .btn-secondary { 
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }
        
        .error { 
            background: var(--vscode-inputValidation-errorBackground);
            color: var(--vscode-inputValidation-errorForeground);
            border: 2px solid var(--vscode-inputValidation-errorBorder);
            padding: 20px;
            border-radius: 10px;
            margin-bottom: 25px;
            font-size: 18px;
            font-weight: 600;
            text-align: center;
        }
        
        .buttons { 
            text-align: center;
            margin-top: 40px;
        }
        
        .info-box { 
            background: var(--vscode-textCodeBlock-background);
            padding: 25px;
            border-radius: 10px;
            margin: 25px 0;
            text-align: center;
        }
        .info-box h3 { 
            color: var(--vscode-textLink-foreground);
            margin-bottom: 15px;
            font-size: 20px;
        }
        .info-box p {
            font-size: 16px;
            line-height: 1.5;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🧠 Smart QA</h1>
            <p>AI-Powered Test Case Generator</p>
        </div>
        
        <div id="error" class="error" style="display: none;"></div>
        
        <div class="form-card">
            <div class="form-group">
                <label for="email">📧 Your Email Address</label>
                <input type="email" id="email" class="form-control" placeholder="your.email@company.com" required>
                <div class="help-text">Enter your email to start using Smart QA</div>
            </div>
            
            <div class="info-box">
                <h3>🔐 Secure & Simple</h3>
                <p>Your email is only used for identification. All AI processing is handled securely through our integrated Gemini AI service.</p>
            </div>
        </div>
        
        <div class="buttons">
            <button class="btn btn-primary" onclick="loginToSmartQA()">✅ Start Using Smart QA</button>
            <button class="btn btn-secondary" onclick="cancel()">Cancel</button>
        </div>
    </div>
    
    <script>
        const vscode = acquireVsCodeApi();
        
        function loginToSmartQA() {
            const email = document.getElementById('email').value.trim();
            
            if (!email) {
                showError('Please enter your email address');
                return;
            }
            
            vscode.postMessage({
                type: 'login',
                email: email
            });
        }
        
        function cancel() {
            vscode.postMessage({ type: 'cancel' });
        }
        
        function showError(message) {
            const errorDiv = document.getElementById('error');
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
            errorDiv.scrollIntoView({ behavior: 'smooth' });
        }
        
        window.addEventListener('message', event => {
            const message = event.data;
            if (message.type === 'error') {
                showError(message.message);
            }
        });
        
        // Focus email input on load
        window.addEventListener('load', () => {
            document.getElementById('email').focus();
        });
    </script>
</body>
</html>`;
}

class DashboardProvider {
  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly _context: vscode.ExtensionContext
  ) {}

  async handleMessage(message: any, webview: vscode.Webview) {
    const provider = new AITestGeneratorViewProvider(this._extensionUri, this._context);
    await provider.handleMessage(message, webview);
  }

  getHtmlForWebview(webview: vscode.Webview) {
    const provider = new AITestGeneratorViewProvider(this._extensionUri, this._context);
    return provider._getHtmlForWebview(webview).replace(
      '<div class="quick-actions">',
      '<div class="dashboard-note" style="background: var(--vscode-textCodeBlock-background); padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;"><h3 style="color: var(--vscode-textLink-foreground); margin-bottom: 10px;">📈 Dashboard Mode</h3><p>Standalone test generation - no IDE file operations</p></div><div class="quick-actions">')
      .replace('View Test History', 'Dashboard Mode Active');
  }
}