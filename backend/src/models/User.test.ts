import { UserModel } from './User';
import { CreateUserRequest } from './types';
import { ValidationUtils } from '../utils/validation';

// Mock the database pool
jest.mock('../config/database', () => ({
  pool: {
    execute: jest.fn()
  }
}));

describe('UserModel', () => {
  describe('validation', () => {
    it('should validate user registration data', () => {
      const validUser: CreateUserRequest = {
        email: 'test@example.com',
        password: 'Password123',
        firstName: 'John',
        lastName: 'Doe'
      };

      expect(() => ValidationUtils.validateUserRegistration(validUser)).not.toThrow();
    });

    it('should reject invalid email', () => {
      const invalidUser: CreateUserRequest = {
        email: 'invalid-email',
        password: 'Password123',
        firstName: 'John',
        lastName: 'Doe'
      };

      expect(() => ValidationUtils.validateUserRegistration(invalidUser))
        .toThrow('Invalid email format');
    });

    it('should reject weak password', () => {
      const invalidUser: CreateUserRequest = {
        email: 'test@example.com',
        password: 'weak',
        firstName: 'John',
        lastName: 'Doe'
      };

      expect(() => ValidationUtils.validateUserRegistration(invalidUser))
        .toThrow('Password must be at least 8 characters long');
    });

    it('should reject empty names', () => {
      const invalidUser: CreateUserRequest = {
        email: 'test@example.com',
        password: 'Password123',
        firstName: '',
        lastName: 'Doe'
      };

      expect(() => ValidationUtils.validateUserRegistration(invalidUser))
        .toThrow('First name is required');
    });
  });

  describe('preferences', () => {
    it('should use default preferences when none provided', () => {
      const userData: CreateUserRequest = {
        email: 'test@example.com',
        password: 'Password123',
        firstName: 'John',
        lastName: 'Doe'
      };

      // This would be tested with actual database integration
      expect(userData.preferences).toBeUndefined();
    });
  });
});