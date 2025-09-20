import * as vscode from 'vscode';

/**
 * Helper class for managing secrets securely in VS Code extension
 */
export class SecretsHelper {
  constructor(private context: vscode.ExtensionContext) {}

  /**
   * Store a secret securely
   */
  async store(key: string, value: string): Promise<void> {
    await this.context.secrets.store(key, value);
  }

  /**
   * Retrieve a secret
   */
  async get(key: string): Promise<string | undefined> {
    return await this.context.secrets.get(key);
  }

  /**
   * Delete a secret
   */
  async delete(key: string): Promise<void> {
    await this.context.secrets.delete(key);
  }

  /**
   * Check if user is authenticated (has email and API key)
   */
  async isAuthenticated(): Promise<boolean> {
    const email = await this.get('user-email');
    const apiKey = await this.get('gemini-api-key');
    return !!(email && apiKey);
  }

  /**
   * Get user email if authenticated
   */
  async getUserEmail(): Promise<string | undefined> {
    return await this.get('user-email');
  }

  /**
   * Clear all authentication data
   */
  async clearAuth(): Promise<void> {
    await this.delete('user-email');
    await this.delete('gemini-api-key');
  }

  /**
   * Validate API key format
   */
  validateApiKey(key: string): boolean {
    return key.startsWith('AIzaSy') && key.length > 20;
  }

  /**
   * Validate email format
   */
  validateEmail(email: string): boolean {
    return email.includes('@') && email.includes('.');
  }
}