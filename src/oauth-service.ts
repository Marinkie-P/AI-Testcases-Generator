import * as vscode from 'vscode';
import { google } from 'googleapis';


export class OAuthService {
    private oauth2Client: any;
    private readonly CLIENT_ID: string;
    private readonly CLIENT_SECRET: string;
    private readonly REDIRECT_URI = 'urn:ietf:wg:oauth:2.0:oob';
    private readonly SCOPES = [
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/userinfo.profile'
    ];

    constructor(private context: vscode.ExtensionContext) {
        // Replace with your actual Google OAuth credentials
        this.CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'PASTE_YOUR_CLIENT_ID_HERE';
        this.CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || 'PASTE_YOUR_CLIENT_SECRET_HERE';
        
        this.oauth2Client = new google.auth.OAuth2(
            this.CLIENT_ID,
            this.CLIENT_SECRET,
            this.REDIRECT_URI
        );
    }

    async authenticate(): Promise<boolean> {
        try {
            // Check if OAuth is properly configured
            if (!this.CLIENT_ID || !this.CLIENT_SECRET || 
                this.CLIENT_ID.includes('your-test-client-id') || 
                this.CLIENT_SECRET.includes('your-test-client-secret')) {
                vscode.window.showErrorMessage('OAuth not configured. Please set real GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.');
                return false;
            }

            // Check if we already have tokens
            const tokens = await this.context.secrets.get('google-tokens');
            if (tokens) {
                this.oauth2Client.setCredentials(JSON.parse(tokens));
                return true;
            }

            // Generate auth URL and open browser
            const authUrl = this.oauth2Client.generateAuthUrl({
                access_type: 'offline',
                scope: this.SCOPES,
            });

            vscode.env.openExternal(vscode.Uri.parse(authUrl));
            return false; // Will be handled by webview form

        } catch (error: any) {
            console.error('OAuth Error:', error);
            vscode.window.showErrorMessage(`Authentication failed: ${error?.message || 'Unknown error'}`);
            return false;
        }
    }



    async isAuthenticated(): Promise<boolean> {
        try {
            const tokens = await this.context.secrets.get('google-tokens');
            const userEmail = await this.context.secrets.get('user-email');
            console.log('Auth check - tokens exist:', !!tokens, 'email:', userEmail);
            return !!tokens && !!userEmail;
        } catch (error) {
            console.error('Auth check error:', error);
            return false;
        }
    }

    async getUserEmail(): Promise<string | undefined> {
        return await this.context.secrets.get('user-email');
    }

    async exchangeCodeForTokens(code: string): Promise<boolean> {
        try {
            // Exchange code for tokens
            const { tokens: newTokens } = await this.oauth2Client.getToken(code.trim());
            this.oauth2Client.setCredentials(newTokens);

            // Store tokens securely
            await this.context.secrets.store('google-tokens', JSON.stringify(newTokens));

            // Get user info
            const oauth2 = google.oauth2({ version: 'v2', auth: this.oauth2Client });
            const userInfo = await oauth2.userinfo.get();
            
            await this.context.secrets.store('user-email', userInfo.data.email || '');
            await this.context.secrets.store('user-name', userInfo.data.name || '');

            vscode.window.showInformationMessage(`✅ Successfully signed in as ${userInfo.data.email}!`);
            return true;
        } catch (error: any) {
            console.error('Token exchange error:', error);
            vscode.window.showErrorMessage(`Authentication failed: ${error.message || 'Invalid authorization code'}`);
            return false;
        }
    }

    async logout(): Promise<void> {
        await this.context.secrets.delete('google-tokens');
        await this.context.secrets.delete('user-email');
        await this.context.secrets.delete('user-name');
        vscode.window.showInformationMessage('✅ Signed out successfully');
    }
}