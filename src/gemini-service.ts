export class GeminiService {
    private apiKey: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async generateTestCases(userStory: string, testType: string, language: string, devType: string): Promise<string> {
        const prompt = this.buildComprehensivePrompt(userStory, testType, language, devType);

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${this.apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 8192
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`Gemini API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
        }
        
        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
    }

    private buildComprehensivePrompt(userStory: string, testType: string, language: string, devType: string): string {
        let prompt = `You are an expert QA engineer and test automation specialist. Generate comprehensive test cases for the following user story:

**User Story**: ${userStory}

**Requirements**:
`;

        if (testType.includes('Basic')) {
            prompt += `
📋 **BASIC TEST CASES** (Generate 25-30 test cases):
1. **Functional Tests**: Happy path, alternative flows, boundary conditions
2. **Security Tests**: SQL injection, XSS, authentication bypass, input validation
3. **Accessibility Tests**: Screen reader compatibility, keyboard navigation, ARIA labels
4. **Edge Cases**: Network failures, timeout scenarios, concurrent users
5. **Performance Tests**: Load testing, memory usage, response times
6. **Error Handling**: Invalid inputs, system failures, recovery scenarios
`;
        }

        if (testType.includes('Unit') && language) {
            const framework = this.getTestFramework(language);
            prompt += `
🧪 **UNIT TESTS** (Generate 15-20 unit tests in ${language}):
- Framework: ${framework}
- Development Type: ${devType}
- Include: Setup/teardown, mocking, assertions, edge cases
- Generate actual runnable test code with proper syntax
- Include imports and dependencies
`;
        }

        prompt += `
**OUTPUT FORMAT**:
- Use clear test case IDs (TC-001, UT-001, etc.)
- Include priority levels (Critical, High, Medium, Low)
- Provide detailed steps for manual tests
- Include expected results
- Add test data examples
- Format code blocks with proper syntax highlighting

**FOCUS AREAS**:
✅ Security vulnerabilities and attack vectors
✅ Accessibility compliance (WCAG 2.1)
✅ Cross-browser/platform compatibility
✅ Performance and scalability
✅ Error handling and recovery
✅ Data validation and sanitization

Generate professional, detailed test cases that a QA team can immediately execute.`;

        return prompt;
    }

    private getTestFramework(language: string): string {
        const frameworks: { [key: string]: string } = {
            'JavaScript': 'Jest',
            'TypeScript': 'Jest',
            'Python': 'pytest',
            'Java': 'JUnit 5',
            'C#': 'NUnit',
            'Go': 'testing',
            'Rust': 'cargo test',
            'Kotlin': 'JUnit 5',
            'Swift': 'XCTest'
        };
        return frameworks[language] || 'Generic';
    }
}