import { Router } from 'express';
import { AuthService } from '../services/auth';
import { asyncHandler } from '../middleware/error';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth';
import { sendSuccess } from '../utils/response';
import { logger } from '../utils/logger';

const router = Router();
const authService = new AuthService();

/**
 * GET /api/users/profile
 * Get current user profile (requires authentication)
 */
router.get('/profile', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const sessionId = req.user?.sessionId;
    
    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Session ID not found',
        code: 'MISSING_SESSION',
      });
    }

    const user = await authService.getProfile(sessionId);

    sendSuccess(res, user, 'Profile retrieved successfully');
  } catch (error) {
    logger.error('Profile retrieval failed', { error, userId: req.user?.id });
    throw error;
  }
}));

export default router;