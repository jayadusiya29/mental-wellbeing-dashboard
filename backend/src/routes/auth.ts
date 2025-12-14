import { Router } from 'express';
import { AuthController } from '../controllers/auth';
import { 
  authenticateToken, 
  authRateLimit, 
  validateAuthRequest,
  securityHeaders 
} from '../middleware/auth';

const router = Router();

// Apply security headers to all auth routes
router.use(securityHeaders);

// Apply rate limiting to all auth routes
router.use(authRateLimit);

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post(
  '/register',
  validateAuthRequest(['email', 'password', 'firstName', 'lastName']),
  AuthController.register
);

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post(
  '/login',
  validateAuthRequest(['email', 'password']),
  AuthController.login
);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (client-side token removal)
 * @access  Public
 */
router.post('/logout', AuthController.logout);

/**
 * @route   GET /api/auth/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/profile', authenticateToken, AuthController.getProfile);

/**
 * @route   PUT /api/auth/preferences
 * @desc    Update user preferences
 * @access  Private
 */
router.put('/preferences', authenticateToken, AuthController.updatePreferences);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh JWT token
 * @access  Private
 */
router.post('/refresh', authenticateToken, AuthController.refreshToken);

/**
 * @route   POST /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
router.post(
  '/change-password',
  authenticateToken,
  validateAuthRequest(['currentPassword', 'newPassword']),
  AuthController.changePassword
);

export default router;