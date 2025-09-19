import * as vscode from "vscode";
import { GoogleGenerativeAI } from "@google/generative-ai";

export function activate(context: vscode.ExtensionContext) {
  console.log("✅ AI Testcase Generator activated!");

  const provider = new AITestGeneratorViewProvider(context.extensionUri, context);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('aiTestGeneratorView', provider)
  );

  let setKey = vscode.commands.registerCommand("aiTestcaseGenerator.setApiKey", async () => {
    const key = await vscode.window.showInputBox({
      prompt: "Enter your Gemini API Key",
      password: true,
    });
    if (key) {
      await context.secrets.store("gemini-api-key", key);
      vscode.window.showInformationMessage("✅ API Key saved!");
    }
  });
  context.subscriptions.push(setKey);

  let generate = vscode.commands.registerCommand("aiTestcaseGenerator.generate", async () => {
    const apiKey = await context.secrets.get("gemini-api-key");
    if (!apiKey) {
      vscode.window.showErrorMessage("❌ No API key found. Set one first.");
      return;
    }

    const userInput = await vscode.window.showInputBox({
      prompt: "Enter user story",
    });
    if (!userInput) return;

    vscode.window.showInformationMessage("🧠 Generating test cases...");

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const result = await model.generateContent([`Generate test cases for: ${userInput}`]);
      const output = result.response.text();

      const fileName = `test-cases-${Date.now()}.md`;
      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
      
      if (workspaceFolder) {
        const filePath = vscode.Uri.joinPath(workspaceFolder.uri, fileName);
        await vscode.workspace.fs.writeFile(filePath, Buffer.from(output, 'utf8'));
        const doc = await vscode.workspace.openTextDocument(filePath);
        await vscode.window.showTextDocument(doc);
        vscode.window.showInformationMessage(`✅ Saved to ${fileName}`);
      }
    } catch (error: any) {
      vscode.window.showErrorMessage(`Error: ${error.message}`);
    }
  });
  context.subscriptions.push(generate);

  let dashboard = vscode.commands.registerCommand("aiTestcaseGenerator.dashboard", async () => {
    const panel = vscode.window.createWebviewPanel(
      'aiDashboard',
      'AI Test Generator',
      vscode.ViewColumn.One,
      { enableScripts: true }
    );
    panel.webview.html = getSimpleDashboard();
  });
  context.subscriptions.push(dashboard);
}



function getSimpleDashboard(): string {
  return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Test Generator Dashboard</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #1e1e1e; color: #fff; }
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; margin-bottom: 30px; }
        .header h1 { font-size: 2.5rem; background: linear-gradient(135deg, #667eea, #764ba2); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .card { background: #2d2d30; border-radius: 12px; padding: 25px; margin-bottom: 20px; box-shadow: 0 4px 20px rgba(0,0,0,0.3); }
        .form-group { margin-bottom: 20px; }
        .form-group label { display: block; margin-bottom: 8px; font-weight: 600; color: #cccccc; }
        .form-control { width: 100%; padding: 12px; border: 2px solid #404040; border-radius: 8px; background: #1e1e1e; color: #fff; font-size: 14px; }
        .form-control:focus { outline: none; border-color: #667eea; }
        .btn { padding: 12px 24px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; transition: all 0.3s; }
        .btn-primary { background: linear-gradient(135deg, #667eea, #764ba2); color: white; }
        .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4); }
        .btn-success { background: #28a745; color: white; }
        .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 20px 0; }
        .metric-card { background: linear-gradient(135deg, #ff6b6b, #ee5a24); padding: 20px; border-radius: 10px; text-align: center; }
        .metric-value { font-size: 2rem; font-weight: bold; }
        .metric-label { font-size: 0.9rem; opacity: 0.9; }
        .output { background: #1e1e1e; border: 2px solid #404040; border-radius: 8px; padding: 20px; max-height: 400px; overflow-y: auto; white-space: pre-wrap; font-family: 'Courier New', monospace; }
        .status { padding: 10px; border-radius: 6px; margin: 10px 0; }
        .status.success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
        .status.error { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
        .loading { display: none; text-align: center; padding: 20px; }
        .spinner { border: 3px solid #404040; border-top: 3px solid #667eea; border-radius: 50%; width: 30px; height: 30px; animation: spin 1s linear infinite; margin: 0 auto 10px; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        @media (max-width: 768px) { .grid { grid-template-columns: 1fr; } }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🧠 AI Test Cases Generator Dashboard</h1>
            <p>Interactive interface for advanced test case generation</p>
        </div>

        <div class="grid">
            <div class="card">
                <h3>🔑 API Configuration</h3>
                <div class="form-group">
                    <label for="apiKey">Gemini API Key</label>
                    <input type="password" id="apiKey" class="form-control" placeholder="Enter your Gemini API key">
                </div>
                <button class="btn btn-success" onclick="setApiKey()">💾 Save API Key</button>
                <div id="apiStatus"></div>
            </div>

            <div class="card">
                <h3>⚙️ Test Configuration</h3>
                <div class="form-group">
                    <label for="platform">Platform</label>
                    <select id="platform" class="form-control">
                        <option value="web">Web Application</option>
                        <option value="mobile">Mobile App</option>
                        <option value="desktop">Desktop App</option>
                        <option value="api">API/Backend</option>
                        <option value="embedded">Embedded System</option>
                        <option value="cloud">Cloud Service</option>
                        <option value="iot">IoT Device</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="language">Programming Language</label>
                    <select id="language" class="form-control">
                        <option value="javascript">JavaScript</option>
                        <option value="typescript">TypeScript</option>
                        <option value="python">Python</option>
                        <option value="java">Java</option>
                        <option value="csharp">C#</option>
                        <option value="go">Go</option>
                        <option value="rust">Rust</option>
                        <option value="kotlin">Kotlin</option>
                        <option value="swift">Swift</option>
                    </select>
                </div>
            </div>
        </div>

        <div class="card">
            <h3>📝 User Story Input</h3>
            <div class="form-group">
                <label for="userStory">Enter your user story or acceptance criteria</label>
                <textarea id="userStory" class="form-control" rows="4" placeholder="Example: As a user, I want to login with my email and password so that I can access my account..."></textarea>
            </div>
            <button class="btn btn-primary" onclick="generateTests()">🚀 Generate Advanced Test Cases</button>
        </div>

        <div class="loading" id="loading">
            <div class="spinner"></div>
            <p>🧠 AI is analyzing your requirements and generating comprehensive test cases...</p>
        </div>

        <div id="metricsSection" style="display: none;">
            <div class="card">
                <h3>📊 Test Coverage Metrics</h3>
                <div class="metrics" id="metrics"></div>
            </div>
        </div>

        <div id="outputSection" style="display: none;">
            <div class="card">
                <h3>🎯 Generated Test Cases</h3>
                <button class="btn btn-success" onclick="copyOutput()" style="float: right;">📋 Copy All</button>
                <div id="output" class="output"></div>
            </div>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();

        // Check API key status on load
        window.addEventListener('load', () => {
            vscode.postMessage({ command: 'checkApiKey' });
        });

        function setApiKey() {
            const apiKey = document.getElementById('apiKey').value;
            if (!apiKey) {
                showStatus('Please enter an API key', 'error');
                return;
            }
            vscode.postMessage({ command: 'setApiKey', apiKey: apiKey });
        }

        function generateTests() {
            const userStory = document.getElementById('userStory').value;
            const platform = document.getElementById('platform').value;
            const language = document.getElementById('language').value;

            if (!userStory) {
                showStatus('Please enter a user story', 'error');
                return;
            }

            document.getElementById('loading').style.display = 'block';
            document.getElementById('outputSection').style.display = 'none';
            document.getElementById('metricsSection').style.display = 'none';

            vscode.postMessage({
                command: 'generateTests',
                userStory: userStory,
                platform: platform,
                language: language
            });
        }

        function copyOutput() {
            const output = document.getElementById('output').textContent;
            navigator.clipboard.writeText(output).then(() => {
                showStatus('✅ Copied to clipboard!', 'success');
            });
        }

        function showStatus(message, type) {
            const status = document.createElement('div');
            status.className = \`status \${type}\`;
            status.textContent = message;
            document.getElementById('apiStatus').appendChild(status);
            setTimeout(() => status.remove(), 3000);
        }

        // Handle messages from extension
        window.addEventListener('message', event => {
            const message = event.data;
            
            switch (message.command) {
                case 'apiKeySet':
                    showStatus('✅ API Key saved successfully!', 'success');
                    document.getElementById('apiKey').value = '';
                    break;
                    
                case 'apiKeyStatus':
                    if (message.hasKey) {
                        showStatus('✅ API Key is configured', 'success');
                    }
                    break;
                    
                case 'testsGenerated':
                    document.getElementById('loading').style.display = 'none';
                    if (message.fileName) {
                        showStatus(\`✅ Test cases saved to \${message.fileName} and opened in editor\`, 'success');
                    } else if (message.output) {
                        document.getElementById('output').textContent = message.output;
                        document.getElementById('outputSection').style.display = 'block';
                        
                        // Show metrics
                        const metricsHtml = \`
                            <div class="metric-card">
                                <div class="metric-value">\${message.metrics.totalTests}</div>
                                <div class="metric-label">Test Scenarios</div>
                            </div>
                            <div class="metric-card">
                                <div class="metric-value">\${message.metrics.securityCoverage}</div>
                                <div class="metric-label">Security Tests</div>
                            </div>
                            <div class="metric-card">
                                <div class="metric-value">\${message.metrics.edgeCases}</div>
                                <div class="metric-label">Edge Cases</div>
                            </div>
                            <div class="metric-card">
                                <div class="metric-value">\${message.metrics.coverageScore}%</div>
                                <div class="metric-label">AI Coverage</div>
                            </div>
                        \`;
                        document.getElementById('metrics').innerHTML = metricsHtml;
                        document.getElementById('metricsSection').style.display = 'block';
                    }
                    break;
                    
                case 'error':
                    document.getElementById('loading').style.display = 'none';
                    showStatus(\`❌ Error: \${message.message}\`, 'error');
                    break;
            }
        });
    </script>
</body>
</html>`;
}

class AITestGeneratorViewProvider implements vscode.WebviewViewProvider {
  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly _context: vscode.ExtensionContext
  ) {}

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ) {
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri]
    };

    webviewView.webview.html = this._getHtmlForWebview();

    webviewView.webview.onDidReceiveMessage(async (message) => {
      switch (message.command) {
        case 'setApiKey':
          await this._context.secrets.store('gemini-api-key', message.apiKey);
          webviewView.webview.postMessage({ command: 'success', message: 'API Key saved!' });
          break;
          
        case 'generateTests':
          const apiKey = await this._context.secrets.get('gemini-api-key');
          if (!apiKey) {
            webviewView.webview.postMessage({ command: 'error', message: 'No API key found' });
            return;
          }
          
          try {
            const genAI = new GoogleGenerativeAI(apiKey);
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            const result = await model.generateContent([`Generate test cases for: ${message.userStory}`]);
            const output = result.response.text();
            
            const fileName = `test-cases-${Date.now()}.md`;
            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            
            if (workspaceFolder) {
              const filePath = vscode.Uri.joinPath(workspaceFolder.uri, fileName);
              await vscode.workspace.fs.writeFile(filePath, Buffer.from(output, 'utf8'));
              const doc = await vscode.workspace.openTextDocument(filePath);
              await vscode.window.showTextDocument(doc);
              webviewView.webview.postMessage({ command: 'success', message: `Saved to ${fileName}` });
            }
          } catch (error: any) {
            webviewView.webview.postMessage({ command: 'error', message: error.message });
          }
          break;
      }
    });
  }

  private _getHtmlForWebview() {
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>AI Test Generator</title>
    <style>
        body { font-family: var(--vscode-font-family); padding: 16px; }
        .form-group { margin-bottom: 16px; }
        .form-control { width: 100%; padding: 8px; border: 1px solid var(--vscode-input-border); border-radius: 4px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); }
        .btn { width: 100%; padding: 10px; border: none; border-radius: 4px; cursor: pointer; background: var(--vscode-button-background); color: var(--vscode-button-foreground); margin-bottom: 8px; }
        .status { padding: 8px; border-radius: 4px; margin: 8px 0; }
        .success { background: green; color: white; }
        .error { background: red; color: white; }
    </style>
</head>
<body>
    <h2>🧠 AI Test Generator</h2>
    
    <div class="form-group">
        <label>API Key</label>
        <input type="password" id="apiKey" class="form-control" placeholder="Enter Gemini API key">
        <button class="btn" onclick="setApiKey()">Save API Key</button>
    </div>
    
    <div class="form-group">
        <label>User Story</label>
        <textarea id="userStory" class="form-control" rows="4" placeholder="Enter user story..."></textarea>
        <button class="btn" onclick="generateTests()">🚀 Generate Tests</button>
    </div>
    
    <div id="status"></div>
    
    <script>
        const vscode = acquireVsCodeApi();
        
        function setApiKey() {
            const apiKey = document.getElementById('apiKey').value;
            if (apiKey) {
                vscode.postMessage({ command: 'setApiKey', apiKey: apiKey });
            }
        }
        
        function generateTests() {
            const userStory = document.getElementById('userStory').value;
            if (userStory) {
                vscode.postMessage({ command: 'generateTests', userStory: userStory });
            }
        }
        
        function showStatus(message, type) {
            const status = document.getElementById('status');
            status.innerHTML = \`<div class="status \${type}">\${message}</div>\`;
        }
        
        window.addEventListener('message', event => {
            const message = event.data;
            if (message.command === 'success') {
                showStatus(message.message, 'success');
            } else if (message.command === 'error') {
                showStatus(message.message, 'error');
            }
        });
    </script>
</body>
</html>`;
  }


}


