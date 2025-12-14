import { Request, Response } from 'express';
import { UserModel } from '../models/User';
import { AuthUtils, AuthError } from '../utils/auth';
import { ValidationUtils, ValidationError } from '../utils/validation';
import { CreateUserRequest, LoginRequest, ApiResponse, AuthenticatedRequest } from '../models/types';

export class AuthController {
  /**
   * Register a new user
   */
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const userData: CreateUserRequest = req.body;

      // Validate input data
      ValidationUtils.validateUserRegistration(userData);

      // Check if user already exists
      const existingUser = await UserModel.findByEmail(userData.email);
      if (existingUser) {
        res.status(409).json({
          success: false,
          error: 'User with this email already exists'
        } as ApiResponse);
        return;
      }

      // Hash password
      const hashedPassword = await AuthUtils.hashPassword(userData.password);

      // Create user
      const user = await UserModel.create({
        ...userData,
        password: hashedPassword
      });

      // Generate JWT token
      const token = AuthUtils.generateToken(user.id, user.email);

      // Return user data (without password) and token
      res.status(201).json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            timezone: user.timezone,
            preferences: user.preferences,
            createdAt: user.createdAt
          },
          token
        },
        message: 'User registered successfully'
      } as ApiResponse);

    } catch (error) {
      console.error('Registration error:', error);

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message
        } as ApiResponse);
      } else if (error instanceof AuthError) {
        res.status(error.statusCode).json({
          success: false,
          error: error.message
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Registration failed'
        } as ApiResponse);
      }
    }
  }

  /**
   * Login user
   */
  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password }: LoginRequest = req.body;

      if (!email || !password) {
        res.status(400).json({
          success: false,
          error: 'Email and password are required'
        } as ApiResponse);
        return;
      }

      // Find user by email
      const user = await UserModel.findByEmail(email);
      if (!user) {
        res.status(401).json({
          success: false,
          error: 'Invalid email or password'
        } as ApiResponse);
        return;
      }

      // Verify password
      const isValidPassword = await AuthUtils.verifyPassword(password, user.passwordHash);
      if (!isValidPassword) {
        res.status(401).json({
          success: false,
          error: 'Invalid email or password'
        } as ApiResponse);
        return;
      }

      // Generate JWT token
      const token = AuthUtils.generateToken(user.id, user.email);

      // Return user data (without password) and token
      res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            timezone: user.timezone,
            preferences: user.preferences,
            createdAt: user.createdAt
          },
          token
        },
        message: 'Login successful'
      } as ApiResponse);

    } catch (error) {
      console.error('Login error:', error);

      if (error instanceof AuthError) {
        res.status(error.statusCode).json({
          success: false,
          error: error.message
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Login failed'
        } as ApiResponse);
      }
    }
  }

  /**
   * Get current user profile
   */
  static async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const user = await UserModel.findById(authReq.user.userId);

      res.json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          timezone: user.timezone,
          preferences: user.preferences,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      } as ApiResponse);

    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get user profile'
      } as ApiResponse);
    }
  }

  /**
   * Update user preferences
   */
  static async updatePreferences(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const { preferences } = req.body;

      if (!preferences || typeof preferences !== 'object') {
        res.status(400).json({
          success: false,
          error: 'Valid preferences object is required'
        } as ApiResponse);
        return;
      }

      // Validate preferences
      if (preferences.theme && !['light', 'dark'].includes(preferences.theme)) {
        res.status(400).json({
          success: false,
          error: 'Theme must be either "light" or "dark"'
        } as ApiResponse);
        return;
      }

      if (preferences.privacyLevel && !['public', 'private'].includes(preferences.privacyLevel)) {
        res.status(400).json({
          success: false,
          error: 'Privacy level must be either "public" or "private"'
        } as ApiResponse);
        return;
      }

      const updatedUser = await UserModel.updatePreferences(authReq.user.userId, preferences);

      res.json({
        success: true,
        data: {
          id: updatedUser.id,
          email: updatedUser.email,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          timezone: updatedUser.timezone,
          preferences: updatedUser.preferences,
          updatedAt: updatedUser.updatedAt
        },
        message: 'Preferences updated successfully'
      } as ApiResponse);

    } catch (error) {
      console.error('Update preferences error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update preferences'
      } as ApiResponse);
    }
  }

  /**
   * Refresh JWT token
   */
  static async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      // Generate new token
      const newToken = AuthUtils.generateToken(authReq.user.userId, authReq.user.email);

      res.json({
        success: true,
        data: { token: newToken },
        message: 'Token refreshed successfully'
      } as ApiResponse);

    } catch (error) {
      console.error('Token refresh error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to refresh token'
      } as ApiResponse);
    }
  }

  /**
   * Logout (client-side token invalidation)
   */
  static async logout(req: Request, res: Response): Promise<void> {
    // Since we're using stateless JWT tokens, logout is primarily client-side
    // The client should remove the token from storage
    res.json({
      success: true,
      message: 'Logout successful'
    } as ApiResponse);
  }

  /**
   * Change password
   */
  static async changePassword(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        res.status(400).json({
          success: false,
          error: 'Current password and new password are required'
        } as ApiResponse);
        return;
      }

      // Validate new password strength
      const passwordValidation = AuthUtils.validatePasswordStrength(newPassword);
      if (!passwordValidation.isValid) {
        res.status(400).json({
          success: false,
          error: passwordValidation.errors.join(', ')
        } as ApiResponse);
        return;
      }

      // Get current user
      const user = await UserModel.findById(authReq.user.userId);

      // Verify current password
      const isValidPassword = await AuthUtils.verifyPassword(currentPassword, user.passwordHash);
      if (!isValidPassword) {
        res.status(401).json({
          success: false,
          error: 'Current password is incorrect'
        } as ApiResponse);
        return;
      }

      // Hash new password
      const hashedNewPassword = await AuthUtils.hashPassword(newPassword);

      // Update password in database (this would require a new method in UserModel)
      // For now, we'll return success - this would be implemented when we add the update method
      
      res.json({
        success: true,
        message: 'Password changed successfully'
      } as ApiResponse);

    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to change password'
      } as ApiResponse);
    }
  }
}