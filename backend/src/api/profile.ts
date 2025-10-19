import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';
import { ProfileService } from '../services/profile';
import { successResponse, errorResponse } from '../utils/response';
import { validateRequestBody, validateQueryParams } from '../utils/validation';
import { z } from 'zod';

const router = Router();
const prisma = new PrismaClient();
const profileService = new ProfileService(prisma);

// Validation schemas
const updateProfileSchema = z.object({
  username: z.string().min(3).max(30).optional(),
  avatarUrl: z.string().url().optional().or(z.literal('')),
  email: z.string().email().optional(),
});

const preferencesSchema = z.object({
  notificationsEnabled: z.boolean().optional(),
  autoPlay: z.boolean().optional(),
  playbackSpeed: z.number().min(0.5).max(3.0).optional(),
  theme: z.enum(['light', 'dark', 'auto']).optional(),
  language: z.string().optional(),
});

const paginationSchema = z.object({
  page: z.string().transform(val => parseInt(val)).pipe(z.number().min(1)).optional(),
  limit: z.string().transform(val => parseInt(val)).pipe(z.number().min(1).max(100)).optional(),
});

// GET /api/profile - Get user profile with statistics
router.get('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    const profile = await profileService.getUserProfile(userId);
    
    return successResponse(res, { profile }, 'Profile retrieved successfully');
  } catch (error) {
    console.error('Get profile error:', error);
    
    if (error instanceof Error) {
      if (error.message === 'User not found') {
        return errorResponse(res, 'User not found', 404);
      }
    }
    
    return errorResponse(res, 'Failed to retrieve profile', 500);
  }
});

// PUT /api/profile - Update user profile
router.put('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    // Validate request body
    const validation = updateProfileSchema.safeParse(req.body);
    if (!validation.success) {
      return errorResponse(res, validation.error.errors[0].message, 400);
    }
    
    const updateData = validation.data;
    
    // Handle empty string avatarUrl (should be null)
    if (updateData.avatarUrl === '') {
      updateData.avatarUrl = undefined;
    }
    
    const updatedUser = await profileService.updateUserProfile(userId, updateData);
    
    return successResponse(res, { user: updatedUser }, 'Profile updated successfully');
  } catch (error) {
    console.error('Update profile error:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('Username already exists') || 
          error.message.includes('Email already exists')) {
        return errorResponse(res, error.message, 400);
      }
      
      if (error.message.includes('Username must be') || 
          error.message.includes('Invalid')) {
        return errorResponse(res, error.message, 400);
      }
    }
    
    return errorResponse(res, 'Failed to update profile', 500);
  }
});

// DELETE /api/profile - Delete user account
router.delete('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    await profileService.deleteUserAccount(userId);
    
    return successResponse(res, null, 'Account deleted successfully');
  } catch (error) {
    console.error('Delete account error:', error);
    
    return errorResponse(res, 'Failed to delete account', 500);
  }
});

// GET /api/profile/subscriptions - Get user subscriptions
router.get('/subscriptions', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    // Validate query parameters
    const validation = paginationSchema.safeParse(req.query);
    if (!validation.success) {
      return errorResponse(res, validation.error.errors[0].message, 400);
    }
    
    const { page = 1, limit = 10 } = validation.data;
    
    const result = await profileService.getUserSubscriptions(userId, page, limit);
    
    return successResponse(res, result, 'Subscriptions retrieved successfully');
  } catch (error) {
    console.error('Get subscriptions error:', error);
    
    return errorResponse(res, 'Failed to retrieve subscriptions', 500);
  }
});

// GET /api/profile/favorites - Get user favorites
router.get('/favorites', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    // Validate query parameters
    const validation = paginationSchema.safeParse(req.query);
    if (!validation.success) {
      return errorResponse(res, validation.error.errors[0].message, 400);
    }
    
    const { page = 1, limit = 10 } = validation.data;
    
    const result = await profileService.getUserFavorites(userId, page, limit);
    
    return successResponse(res, result, 'Favorites retrieved successfully');
  } catch (error) {
    console.error('Get favorites error:', error);
    
    return errorResponse(res, 'Failed to retrieve favorites', 500);
  }
});

// GET /api/profile/stats - Get user statistics
router.get('/stats', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    const [stats, weeklyStats, monthlyStats] = await Promise.all([
      profileService.getListenHistoryStats(userId),
      profileService.getWeeklyStats(userId),
      profileService.getMonthlyStats(userId),
    ]);
    
    return successResponse(res, {
      overall: stats,
      weekly: weeklyStats,
      monthly: monthlyStats,
    }, 'Statistics retrieved successfully');
  } catch (error) {
    console.error('Get stats error:', error);
    
    return errorResponse(res, 'Failed to retrieve statistics', 500);
  }
});

// GET /api/profile/activity - Get user activity timeline
router.get('/activity', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    // Validate query parameters
    const validation = paginationSchema.safeParse(req.query);
    if (!validation.success) {
      return errorResponse(res, validation.error.errors[0].message, 400);
    }
    
    const { page = 1, limit = 20 } = validation.data;
    
    const result = await profileService.getUserActivity(userId, page, limit);
    
    return successResponse(res, result, 'Activity retrieved successfully');
  } catch (error) {
    console.error('Get activity error:', error);
    
    return errorResponse(res, 'Failed to retrieve activity', 500);
  }
});

// GET /api/profile/preferences - Get user preferences
router.get('/preferences', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    const preferences = await profileService.getUserPreferences(userId);
    
    return successResponse(res, { preferences }, 'Preferences retrieved successfully');
  } catch (error) {
    console.error('Get preferences error:', error);
    
    return errorResponse(res, 'Failed to retrieve preferences', 500);
  }
});

// PUT /api/profile/preferences - Update user preferences
router.put('/preferences', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    // Validate request body
    const validation = preferencesSchema.safeParse(req.body);
    if (!validation.success) {
      return errorResponse(res, validation.error.errors[0].message, 400);
    }
    
    const preferences = validation.data;
    
    await profileService.updateUserPreferences(userId, preferences);
    
    return successResponse(res, null, 'Preferences updated successfully');
  } catch (error) {
    console.error('Update preferences error:', error);
    
    return errorResponse(res, 'Failed to update preferences', 500);
  }
});

// POST /api/profile/avatar - Upload avatar (placeholder for file upload)
router.post('/avatar', authenticateToken, async (req: Request, res: Response) => {
  try {
    // This is a placeholder for avatar upload functionality
    // In a real implementation, you would handle file upload here
    // using multer or similar middleware
    
    return errorResponse(res, 'Avatar upload not implemented yet', 501);
  } catch (error) {
    console.error('Upload avatar error:', error);
    
    return errorResponse(res, 'Failed to upload avatar', 500);
  }
});

// GET /api/profile/export - Export user data (GDPR compliance)
router.get('/export', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    // Get all user data for export
    const [profile, subscriptions, favorites, listenHistory] = await Promise.all([
      profileService.getUserProfile(userId),
      profileService.getUserSubscriptions(userId, 1, 1000), // Get all subscriptions
      profileService.getUserFavorites(userId, 1, 1000), // Get all favorites
      // Get all listen history (you would implement this method)
      prisma.listenHistory.findMany({
        where: { userId },
        include: {
          episode: {
            select: {
              title: true,
              channel: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      }),
    ]);
    
    const exportData = {
      profile: profile.user,
      statistics: profile.statistics,
      subscriptions: subscriptions.subscriptions,
      favorites: favorites.favorites,
      listenHistory,
      exportedAt: new Date().toISOString(),
    };
    
    // Set headers for file download
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="podcast-data-${userId}.json"`);
    
    return res.json(exportData);
  } catch (error) {
    console.error('Export data error:', error);
    
    return errorResponse(res, 'Failed to export data', 500);
  }
});

// Error handling middleware for this router
router.use((error: Error, req: Request, res: Response, next: any) => {
  console.error('Profile API error:', error);
  return errorResponse(res, 'Internal server error', 500);
});

export default router;