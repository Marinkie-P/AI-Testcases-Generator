# 🧠 Smart QA Demo Example

## Input User Story
```
User can login with email and password, reset password if forgotten, and receive email confirmation
```

## Generated Output (Sample)

# 🧠 AI-Generated Test Cases - Smart QA v1.0.0 (Gemini AI)

**User Story**: User can login with email and password, reset password if forgotten, and receive email confirmation
**Test Type**: Both Basic and Unit Tests
**Language**: JavaScript
**Development Type**: Frontend
**Generated**: 2024-01-15 10:30:45

## 📊 Test Coverage Metrics
- **Total Test Scenarios**: 65
- **Security Tests**: 12
- **Accessibility Tests**: 8
- **Edge Cases**: 15
- **Performance Tests**: 6

## 🛡️ Basic Test Cases

### TC-001: Happy Path Login
**Priority**: Critical
**Description**: Test successful login with valid credentials
**Steps**:
1. Navigate to login page
2. Enter valid email address
3. Enter correct password
4. Click login button
5. Verify user is redirected to dashboard
**Expected Result**: User successfully logged in and redirected

### TC-002: Invalid Email Format
**Priority**: High
**Description**: Test login with invalid email format
**Steps**:
1. Navigate to login page
2. Enter invalid email (e.g., "notanemail")
3. Enter any password
4. Click login button
**Expected Result**: Error message "Please enter a valid email address"

### TC-003: SQL Injection Prevention
**Priority**: Critical
**Description**: Test SQL injection attack prevention
**Steps**:
1. Navigate to login page
2. Enter email: `admin@test.com'; DROP TABLE users; --`
3. Enter password: `password`
4. Click login button
**Expected Result**: Login fails safely, no database damage

### TC-004: Password Reset Flow
**Priority**: High
**Description**: Test password reset functionality
**Steps**:
1. Navigate to login page
2. Click "Forgot Password" link
3. Enter valid email address
4. Click "Send Reset Link"
5. Check email for reset link
6. Click reset link
7. Enter new password
8. Confirm new password
**Expected Result**: Password successfully reset, confirmation email sent

### TC-005: Brute Force Protection
**Priority**: Critical
**Description**: Test account lockout after multiple failed attempts
**Steps**:
1. Navigate to login page
2. Enter valid email
3. Enter wrong password 5 times
4. Attempt 6th login
**Expected Result**: Account temporarily locked, security notification sent

## 🧪 Unit Tests (JavaScript)

### Framework: Jest

```javascript
describe('Login Authentication', () => {
  let authService;
  let mockEmailService;
  
  beforeEach(() => {
    authService = new AuthService();
    mockEmailService = jest.fn();
  });

  test('should authenticate user with valid credentials', async () => {
    // Arrange
    const credentials = {
      email: 'user@example.com',
      password: 'validPassword123'
    };
    
    // Act
    const result = await authService.login(credentials);
    
    // Assert
    expect(result.success).toBe(true);
    expect(result.user.email).toBe(credentials.email);
    expect(result.token).toBeDefined();
  });
  
  test('should reject invalid email format', async () => {
    // Arrange
    const credentials = {
      email: 'invalid-email',
      password: 'password123'
    };
    
    // Act & Assert
    await expect(authService.login(credentials))
      .rejects.toThrow('Invalid email format');
  });
  
  test('should prevent SQL injection in email field', async () => {
    // Arrange
    const maliciousCredentials = {
      email: "admin@test.com'; DROP TABLE users; --",
      password: 'password'
    };
    
    // Act
    const result = await authService.login(maliciousCredentials);
    
    // Assert
    expect(result.success).toBe(false);
    expect(result.error).toBe('Authentication failed');
  });
  
  test('should send password reset email', async () => {
    // Arrange
    const email = 'user@example.com';
    authService.emailService = mockEmailService;
    
    // Act
    await authService.requestPasswordReset(email);
    
    // Assert
    expect(mockEmailService).toHaveBeenCalledWith({
      to: email,
      subject: 'Password Reset Request',
      template: 'password-reset'
    });
  });
  
  test('should lock account after 5 failed attempts', async () => {
    // Arrange
    const credentials = {
      email: 'user@example.com',
      password: 'wrongPassword'
    };
    
    // Act - Attempt login 5 times
    for (let i = 0; i < 5; i++) {
      await authService.login(credentials);
    }
    
    const sixthAttempt = await authService.login(credentials);
    
    // Assert
    expect(sixthAttempt.success).toBe(false);
    expect(sixthAttempt.error).toBe('Account temporarily locked');
  });
});

describe('Password Reset', () => {
  test('should validate password strength', () => {
    // Arrange
    const weakPassword = '123';
    const strongPassword = 'SecurePass123!';
    
    // Act & Assert
    expect(authService.validatePassword(weakPassword)).toBe(false);
    expect(authService.validatePassword(strongPassword)).toBe(true);
  });
  
  test('should expire reset tokens after 1 hour', async () => {
    // Arrange
    const email = 'user@example.com';
    const token = await authService.generateResetToken(email);
    
    // Mock time passage
    jest.advanceTimersByTime(3600001); // 1 hour + 1ms
    
    // Act
    const isValid = await authService.validateResetToken(token);
    
    // Assert
    expect(isValid).toBe(false);
  });
});
```

## 🎯 Edge Cases

### EDGE-001: Network Connectivity Issues
**Priority**: Medium
**Description**: Test login behavior during network interruptions
**Steps**:
1. Start login process
2. Simulate network disconnection
3. Complete form submission
4. Restore network connection
**Expected Result**: Appropriate error handling and retry mechanism

### EDGE-002: Concurrent Login Attempts
**Priority**: Medium
**Description**: Test multiple simultaneous login attempts
**Steps**:
1. Open multiple browser tabs
2. Attempt login simultaneously
3. Verify session handling
**Expected Result**: Only one active session, others handled gracefully

### EDGE-003: Special Characters in Password
**Priority**: Low
**Description**: Test password with special characters
**Steps**:
1. Create account with password: `P@ssw0rd!#$%^&*()`
2. Attempt login with same password
**Expected Result**: Login successful, special characters handled correctly

## 🛡️ Security Test Cases

### SEC-001: XSS Prevention in Email Field
**Priority**: Critical
**Test Data**: `<script>alert('XSS')</script>@test.com`
**Expected Result**: Script not executed, input sanitized

### SEC-002: CSRF Token Validation
**Priority**: Critical
**Description**: Verify CSRF protection on login form
**Expected Result**: Requests without valid CSRF token rejected

### SEC-003: Password Encryption
**Priority**: Critical
**Description**: Verify passwords are properly hashed
**Expected Result**: Plain text passwords never stored or logged

## ♿ Accessibility Test Cases

### ACC-001: Screen Reader Compatibility
**Priority**: High
**Description**: Test login form with screen reader
**Expected Result**: All form elements properly labeled and announced

### ACC-002: Keyboard Navigation
**Priority**: High
**Description**: Test complete login flow using only keyboard
**Expected Result**: All interactive elements accessible via keyboard

### ACC-003: Color Contrast
**Priority**: Medium
**Description**: Verify error messages meet WCAG contrast requirements
**Expected Result**: Minimum 4.5:1 contrast ratio for error text

## ⚡ Performance Test Cases

### PERF-001: Login Response Time
**Priority**: Medium
**Description**: Measure login API response time
**Expected Result**: Response time < 2 seconds under normal load

### PERF-002: Concurrent User Load
**Priority**: Medium
**Description**: Test 100 simultaneous login attempts
**Expected Result**: System remains responsive, no timeouts

---
**Powered by Gemini AI** | **Gmail Authenticated**

## 📧 Email Results

When you choose to email these results, recipients receive:

- 📊 **Metrics Dashboard**: Visual test coverage summary
- 📋 **Complete Test Cases**: All generated tests in readable format
- 🛡️ **Security Highlights**: Key security test scenarios
- ⚡ **Performance Summary**: Load and response time tests
- ♿ **Accessibility Checklist**: WCAG compliance tests
- 📎 **Markdown Attachment**: Original test file for easy sharing

**Sample Email Subject**: 🧠 AI-Generated Test Cases - Smart QA Results

---

**Transform your QA process with AI-powered intelligence!** 🧠✨