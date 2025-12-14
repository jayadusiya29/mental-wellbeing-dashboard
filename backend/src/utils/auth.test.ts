import { AuthUtils, AuthError } from './auth';

// Mock environment variables
process.env.JWT_SECRET = 'test-secret-key';
process.env.JWT_EXPIRES_IN = '1h';
process.env.BCRYPT_ROUNDS = '4'; // Lower rounds for faster tests

describe('AuthUtils', () => {
  describe('password hashing', () => {
    it('should hash passwords correctly', async () => {
      const password = 'TestPassword123!';
      const hash = await AuthUtils.hashPassword(password);
      
      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(50);
    });

    it('should verify passwords correctly', async () => {
      const password = 'TestPassword123!';
      const hash = await AuthUtils.hashPassword(password);
      
      const isValid = await AuthUtils.verifyPassword(password, hash);
      expect(isValid).toBe(true);
      
      const isInvalid = await AuthUtils.verifyPassword('WrongPassword', hash);
      expect(isInvalid).toBe(false);
    });
  });

  describe('JWT tokens', () => {
    it('should generate valid JWT tokens', () => {
      const userId = 123;
      const email = 'test@example.com';
      
      const token = AuthUtils.generateToken(userId, email);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should verify and decode JWT tokens', () => {
      const userId = 123;
      const email = 'test@example.com';
      
      const token = AuthUtils.generateToken(userId, email);
      const decoded = AuthUtils.verifyToken(token);
      
      expect(decoded.userId).toBe(userId);
      expect(decoded.email).toBe(email);
      expect(decoded.iat).toBeDefined();
      expect(decoded.exp).toBeDefined();
    });

    it('should reject invalid tokens', () => {
      expect(() => AuthUtils.verifyToken('invalid-token')).toThrow(AuthError);
      expect(() => AuthUtils.verifyToken('')).toThrow(AuthError);
    });

    it('should extract tokens from authorization headers', () => {
      const token = 'valid-jwt-token';
      const authHeader = `Bearer ${token}`;
      
      const extracted = AuthUtils.extractTokenFromHeader(authHeader);
      expect(extracted).toBe(token);
    });

    it('should reject invalid authorization headers', () => {
      expect(() => AuthUtils.extractTokenFromHeader(undefined)).toThrow(AuthError);
      expect(() => AuthUtils.extractTokenFromHeader('Invalid header')).toThrow(AuthError);
      expect(() => AuthUtils.extractTokenFromHeader('Basic token')).toThrow(AuthError);
    });
  });

  describe('password validation', () => {
    it('should validate strong passwords', () => {
      const strongPassword = 'StrongPass123!';
      const result = AuthUtils.validatePasswordStrength(strongPassword);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject weak passwords', () => {
      const weakPasswords = [
        'short',           // Too short
        'nouppercase123!', // No uppercase
        'NOLOWERCASE123!', // No lowercase
        'NoNumbers!',      // No numbers
        'NoSpecialChars123' // No special characters
      ];

      weakPasswords.forEach(password => {
        const result = AuthUtils.validatePasswordStrength(password);
        expect(result.isValid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
      });
    });

    it('should reject extremely long passwords', () => {
      const longPassword = 'a'.repeat(200);
      const result = AuthUtils.validatePasswordStrength(longPassword);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be less than 128 characters');
    });
  });

  describe('secure token generation', () => {
    it('should generate secure random tokens', () => {
      const token1 = AuthUtils.generateSecureToken();
      const token2 = AuthUtils.generateSecureToken();
      
      expect(token1).toBeDefined();
      expect(token2).toBeDefined();
      expect(token1).not.toBe(token2);
      expect(token1.length).toBe(32);
    });

    it('should generate tokens of specified length', () => {
      const token = AuthUtils.generateSecureToken(64);
      expect(token.length).toBe(64);
    });

    it('should generate session IDs', () => {
      const sessionId = AuthUtils.generateSessionId();
      expect(sessionId).toBeDefined();
      expect(sessionId.length).toBe(64);
    });
  });

  describe('token expiry checking', () => {
    it('should detect tokens that are not expiring soon', () => {
      const userId = 123;
      const email = 'test@example.com';
      const token = AuthUtils.generateToken(userId, email);
      
      const isExpiringSoon = AuthUtils.isTokenExpiringSoon(token);
      expect(isExpiringSoon).toBe(false);
    });

    it('should handle invalid tokens in expiry check', () => {
      const isExpiringSoon = AuthUtils.isTokenExpiringSoon('invalid-token');
      expect(isExpiringSoon).toBe(true);
    });
  });
});