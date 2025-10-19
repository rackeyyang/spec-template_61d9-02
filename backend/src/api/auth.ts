import { Router } from 'express';
import { AuthService } from '../services/auth';
import { asyncHandler } from '../middleware/error';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth';
import { sendSuccess, sendCreated, sendError } from '../utils/response';
import { logger } from '../utils/logger';

const router = Router();
const authService = new AuthService();

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', asyncHandler(async (req, res) => {
  try {
    const { email, password, username } = req.body;

    const result = await authService.register({
      email,
      password,
      username,
    });

    logger.info('User registration successful', { 
      userId: result.user.id, 
      email: result.user.email 
    });

    sendCreated(res, result, 'User registered successfully');
  } catch (error) {
    logger.error('User registration failed', { error, body: req.body });
    throw error;
  }
}));

/**
 * POST /api/auth/login
 * Login user
 */
router.post('/login', asyncHandler(async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await authService.login({
      email,
      password,
    });

    logger.info('User login successful', { 
      userId: result.user.id, 
      email: result.user.email 
    });

    sendSuccess(res, result, 'Login successful');
  } catch (error) {
    logger.error('User login failed', { error, email: req.body.email });
    throw error;
  }
}));

/**
 * POST /api/auth/logout
 * Logout user (requires authentication)
 */
router.post('/logout', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const sessionId = req.user?.sessionId;
    
    if (!sessionId) {
      return sendError(res, 'Session ID not found', 400);
    }

    await authService.logout(sessionId);

    logger.info('User logout successful', { 
      userId: req.user?.id, 
      sessionId 
    });

    sendSuccess(res, null, 'Logout successful');
  } catch (error) {
    logger.error('User logout failed', { error, userId: req.user?.id });
    throw error;
  }
}));

/**
 * POST /api/auth/refresh
 * Refresh user token (requires authentication)
 */
router.post('/refresh', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const sessionId = req.user?.sessionId;
    
    if (!sessionId) {
      return sendError(res, 'Session ID not found', 400);
    }

    const result = await authService.refreshSession(sessionId);

    logger.info('Token refresh successful', { 
      userId: req.user?.id, 
      sessionId 
    });

    sendSuccess(res, result, 'Token refreshed successfully');
  } catch (error) {
    logger.error('Token refresh failed', { error, userId: req.user?.id });
    throw error;
  }
}));

/**
 * GET /api/auth/me
 * Get current user profile (requires authentication)
 */
router.get('/me', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const sessionId = req.user?.sessionId;
    
    if (!sessionId) {
      return sendError(res, 'Session ID not found', 400);
    }

    const user = await authService.getProfile(sessionId);

    sendSuccess(res, user, 'Profile retrieved successfully');
  } catch (error) {
    logger.error('Profile retrieval failed', { error, userId: req.user?.id });
    throw error;
  }
}));

export default router;