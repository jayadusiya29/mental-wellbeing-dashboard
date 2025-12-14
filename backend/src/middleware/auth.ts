import { Request, Response, NextFunction } from 'express';
import { AuthUtils, AuthError } from '../utils/auth';
import { UserModel } from '../models/User';
import { AuthenticatedRequest } from '../models/types';

/**
 * Middleware to authenticate JWT tokens
 */
export const authenticateToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authReq = req as AuthenticatedRequest;
  try {
    const token = AuthUtils.extractTokenFromHeader(req.headers.authorization);
    const decoded = AuthUtils.verifyToken(token);

    // Verify user still exists
    const user = await UserModel.findById(decoded.userId);
    if (!user) {
      throw new AuthError('User not found', 401);
    }

    // Attach user info to request
    authReq.user = decoded;

    // Check if token needs refresh and add to response headers
    const refreshedToken = AuthUtils.refreshTokenIfNeeded(token);
    if (refreshedToken) {
      res.setHeader('X-Refreshed-Token', refreshedToken);
    }

    next();
  } catch (error) {
    if (error instanceof AuthError) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message
      });
    } else {
      res.status(401).json({
        success: false,
        error: 'Authentication failed'
      });
    }
  }
};

/**
 * Optional authentication middleware - doesn't fail if no token provided
 */
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authReq = req as AuthenticatedRequest;
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return next();
    }

    const token = AuthUtils.extractTokenFromHeader(authHeader);
    const decoded = AuthUtils.verifyToken(token);

    // Verify user still exists
    const user = await UserModel.findById(decoded.userId);
    if (user) {
      authReq.user = decoded;
    }

    next();
  } catch (error) {
    // For optional auth, we don't fail on auth errors
    next();
  }
};

/**
 * Middleware to check if user owns a resource
 */
export const requireOwnership = (userIdParam: string = 'userId') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
      return;
    }

    const resourceUserId = parseInt(req.params[userIdParam]);
    if (isNaN(resourceUserId) || resourceUserId !== authReq.user.userId) {
      res.status(403).json({
        success: false,
        error: 'Access denied: You can only access your own resources'
      });
      return;
    }

    next();
  };
};

/**
 * Rate limiting middleware for authentication endpoints
 */
export const authRateLimit = (() => {
  const attempts: Map<string, { count: number; resetTime: number }> = new Map();
  const MAX_ATTEMPTS = 5;
  const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

  return (req: Request, res: Response, next: NextFunction): void => {
    // Skip rate limiting in test environment
    if (process.env.NODE_ENV === 'test') {
      return next();
    }

    const clientId = req.ip || 'unknown';
    const now = Date.now();
    
    const clientAttempts = attempts.get(clientId);
    
    if (clientAttempts) {
      if (now > clientAttempts.resetTime) {
        // Reset window
        attempts.set(clientId, { count: 1, resetTime: now + WINDOW_MS });
      } else if (clientAttempts.count >= MAX_ATTEMPTS) {
        res.status(429).json({
          success: false,
          error: 'Too many authentication attempts. Please try again later.',
          retryAfter: Math.ceil((clientAttempts.resetTime - now) / 1000)
        });
        return;
      } else {
        clientAttempts.count++;
      }
    } else {
      attempts.set(clientId, { count: 1, resetTime: now + WINDOW_MS });
    }

    next();
  };
})();

/**
 * Middleware to validate request body for authentication
 */
export const validateAuthRequest = (requiredFields: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const missingFields = requiredFields.filter(field => !req.body[field]);
    
    if (missingFields.length > 0) {
      res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')}`
      });
      return;
    }

    next();
  };
};

/**
 * Security headers middleware
 */
export const securityHeaders = (req: Request, res: Response, next: NextFunction): void => {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  
  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // Enable XSS protection
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Strict transport security (HTTPS only)
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  
  // Content Security Policy
  res.setHeader('Content-Security-Policy', "default-src 'self'");
  
  next();
};