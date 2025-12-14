import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthTokenPayload } from '../models/types';

export class AuthError extends Error {
  constructor(message: string, public statusCode: number = 401) {
    super(message);
    this.name = 'AuthError';
  }
}

export class AuthUtils {
  private static readonly JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key';
  private static readonly JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
  private static readonly BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12');

  /**
   * Hash a password using bcrypt
   */
  static async hashPassword(password: string): Promise<string> {
    try {
      return await bcrypt.hash(password, this.BCRYPT_ROUNDS);
    } catch (error) {
      throw new AuthError('Failed to hash password', 500);
    }
  }

  /**
   * Verify a password against its hash
   */
  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
      return await bcrypt.compare(password, hash);
    } catch (error) {
      throw new AuthError('Failed to verify password', 500);
    }
  }

  /**
   * Generate a JWT token for a user
   */
  static generateToken(userId: number, email: string): string {
    try {
      const payload = {
        userId,
        email
      };

      return jwt.sign(payload, this.JWT_SECRET, {
        expiresIn: '7d'
      });
    } catch (error) {
      throw new AuthError('Failed to generate token', 500);
    }
  }

  /**
   * Verify and decode a JWT token
   */
  static verifyToken(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.JWT_SECRET) as AuthTokenPayload;
      return decoded;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new AuthError('Token has expired', 401);
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new AuthError('Invalid token', 401);
      } else {
        throw new AuthError('Token verification failed', 401);
      }
    }
  }

  /**
   * Extract token from Authorization header
   */
  static extractTokenFromHeader(authHeader: string | undefined): string {
    if (!authHeader) {
      throw new AuthError('No authorization header provided', 401);
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw new AuthError('Invalid authorization header format', 401);
    }

    return parts[1];
  }

  /**
   * Generate a secure random token for password reset, etc.
   */
  static generateSecureToken(length: number = 32): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    return result;
  }

  /**
   * Check if a token is about to expire (within 1 hour)
   */
  static isTokenExpiringSoon(token: string): boolean {
    try {
      const decoded = this.verifyToken(token);
      const now = Math.floor(Date.now() / 1000);
      const timeUntilExpiry = decoded.exp - now;
      
      // Return true if token expires within 1 hour (3600 seconds)
      return timeUntilExpiry < 3600;
    } catch {
      return true; // If we can't verify the token, consider it expiring
    }
  }

  /**
   * Refresh a token if it's about to expire
   */
  static refreshTokenIfNeeded(token: string): string | null {
    try {
      if (this.isTokenExpiringSoon(token)) {
        const decoded = this.verifyToken(token);
        return this.generateToken(decoded.userId, decoded.email);
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Validate password strength
   */
  static validatePasswordStrength(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    if (password.length > 128) {
      errors.push('Password must be less than 128 characters');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Generate a secure session ID
   */
  static generateSessionId(): string {
    return this.generateSecureToken(64);
  }
}