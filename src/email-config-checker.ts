import * as vscode from 'vscode';
import { EmailService } from './email-service';
import { GmailIntegration } from './gmail-integration';

export class EmailConfigChecker {
    private context: vscode.ExtensionContext;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    async checkEmailConfiguration(): Promise<{
        hasEmailSetup: boolean;
        method: 'app-password' | 'oauth' | 'none';
        email?: string;
    }> {
        const emailService = new EmailService(this.context);
        const gmailIntegration = new GmailIntegration(this.context);

        const hasAppPassword = await emailService.isConfigured();
        const hasOAuth = await gmailIntegration.isConfigured();

        if (hasAppPassword) {
            const email = await this.context.secrets.get('gmail-email');
            return {
                hasEmailSetup: true,
                method: 'app-password',
                email: email
            };
        }

        if (hasOAuth) {
            const email = await gmailIntegration.getConfiguredEmail();
            return {
                hasEmailSetup: true,
                method: 'oauth',
                email: email
            };
        }

        return {
            hasEmailSetup: false,
            method: 'none'
        };
    }

    async showEmailStatus(): Promise<void> {
        const config = await this.checkEmailConfiguration();

        if (config.hasEmailSetup) {
            const method = config.method === 'app-password' ? 'Gmail App Password' : 'OAuth Integration';
            vscode.window.showInformationMessage(
                `✅ Email configured: ${method} (${config.email || 'Unknown'})`
            );
        } else {
            const choice = await vscode.window.showWarningMessage(
                '⚠️ Email not configured. Test results will be copied to clipboard.',
                'Setup Gmail Now',
                'View Setup Guide'
            );

            if (choice === 'Setup Gmail Now') {
                await vscode.commands.executeCommand('aiTestcaseGenerator.setupGmail');
            } else if (choice === 'View Setup Guide') {
                const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
                if (workspaceFolder) {
                    const guidePath = vscode.Uri.joinPath(workspaceFolder.uri, 'GMAIL_SETUP_GUIDE.md');
                    const doc = await vscode.workspace.openTextDocument(guidePath);
                    await vscode.window.showTextDocument(doc);
                }
            }
        }
    }

    async promptEmailSetupIfNeeded(): Promise<boolean> {
        const config = await this.checkEmailConfiguration();
        
        if (!config.hasEmailSetup) {
            const choice = await vscode.window.showInformationMessage(
                '📧 Would you like to set up email sending for test results?',
                'Yes, Setup Gmail',
                'No, Use Clipboard',
                'Don\'t Ask Again'
            );

            if (choice === 'Yes, Setup Gmail') {
                await vscode.commands.executeCommand('aiTestcaseGenerator.setupGmail');
                return true;
            } else if (choice === 'Don\'t Ask Again') {
                const config = vscode.workspace.getConfiguration('aiTestGen.gmail');
                await config.update('autoPromptSetup', false, vscode.ConfigurationTarget.Global);
            }
        }

        return config.hasEmailSetup;
    }
}