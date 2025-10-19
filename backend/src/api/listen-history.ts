import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';
import { successResponse, errorResponse } from '../utils/response';
import { 
  validateListenHistoryData, 
  validateListenHistoryQuery,
  sanitizeListenHistory,
  isEpisodeCompleted,
  ListenHistoryQuery
} from '../models/listen-history';
import { z } from 'zod';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const createListenHistorySchema = z.object({
  episodeId: z.string().min(1, 'Episode ID is required'),
  progressSeconds: z.number().min(0, 'Progress seconds must be non-negative'),
  completed: z.boolean().optional(),
});

const updateListenHistorySchema = z.object({
  progressSeconds: z.number().min(0, 'Progress seconds must be non-negative'),
  completed: z.boolean().optional(),
});

// GET /api/listen-history - Get user's listen history with pagination and filtering
router.get('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    // Validate and parse query parameters
    let queryParams: ListenHistoryQuery;
    try {
      queryParams = validateListenHistoryQuery(req.query);
    } catch (error) {
      return errorResponse(res, error instanceof Error ? error.message : 'Invalid query parameters', 400);
    }
    
    const {
      page = 1,
      limit = 10,
      completed,
      sortBy = 'lastListenedAt',
      order = 'desc'
    } = queryParams;
    
    const skip = (page - 1) * limit;
    
    // Build where clause
    const whereClause: any = { userId };
    if (completed !== undefined) {
      whereClause.completed = completed;
    }
    
    // Build order by clause
    const orderByClause: any = {};
    orderByClause[sortBy] = order;
    
    // Get listen history with episode and channel data
    const [history, total] = await Promise.all([
      prisma.listenHistory.findMany({
        where: whereClause,
        include: {
          episode: {
            select: {
              id: true,
              title: true,
              description: true,
              audioUrl: true,
              duration: true,
              publishedAt: true,
              channel: {
                select: {
                  id: true,
                  name: true,
                  imageUrl: true,
                },
              },
            },
          },
        },
        orderBy: orderByClause,
        skip,
        take: limit,
      }),
      prisma.listenHistory.count({
        where: whereClause,
      }),
    ]);
    
    const totalPages = Math.ceil(total / limit);
    
    // Sanitize the data
    const sanitizedHistory = history.map(sanitizeListenHistory);
    
    return successResponse(res, {
      history: sanitizedHistory,
      total,
      page,
      totalPages,
    }, 'Listen history retrieved successfully');
  } catch (error) {
    console.error('Get listen history error:', error);
    return errorResponse(res, 'Failed to retrieve listen history', 500);
  }
});

// POST /api/listen-history - Create or update listen history entry
router.post('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    // Validate request body
    const validation = createListenHistorySchema.safeParse(req.body);
    if (!validation.success) {
      return errorResponse(res, validation.error.errors[0].message, 400);
    }
    
    const { episodeId, progressSeconds, completed } = validation.data;
    
    // Check if episode exists
    const episode = await prisma.episode.findUnique({
      where: { id: episodeId },
      select: { id: true, duration: true },
    });
    
    if (!episode) {
      return errorResponse(res, 'Episode not found', 404);
    }
    
    // Determine if episode should be marked as completed
    const shouldBeCompleted = completed !== undefined 
      ? completed 
      : isEpisodeCompleted(progressSeconds, episode.duration);
    
    // Create or update listen history entry
    const listenHistory = await prisma.listenHistory.upsert({
      where: {
        userId_episodeId: {
          userId,
          episodeId,
        },
      },
      create: {
        userId,
        episodeId,
        progressSeconds,
        completed: shouldBeCompleted,
        lastListenedAt: new Date(),
        listenCount: 1,
      },
      update: {
        progressSeconds,
        completed: shouldBeCompleted,
        lastListenedAt: new Date(),
        listenCount: {
          increment: 1,
        },
      },
      include: {
        episode: {
          select: {
            id: true,
            title: true,
            description: true,
            audioUrl: true,
            duration: true,
            publishedAt: true,
            channel: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
          },
        },
      },
    });
    
    const sanitizedHistory = sanitizeListenHistory(listenHistory);
    
    return successResponse(res, {
      history: sanitizedHistory,
    }, 'Listen history updated successfully');
  } catch (error) {
    console.error('Create/update listen history error:', error);
    
    if (error instanceof Error && error.message.includes('Episode not found')) {
      return errorResponse(res, 'Episode not found', 404);
    }
    
    return errorResponse(res, 'Failed to update listen history', 500);
  }
});

// GET /api/listen-history/:episodeId - Get listen history for specific episode
router.get('/:episodeId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { episodeId } = req.params;
    
    if (!episodeId) {
      return errorResponse(res, 'Episode ID is required', 400);
    }
    
    const listenHistory = await prisma.listenHistory.findUnique({
      where: {
        userId_episodeId: {
          userId,
          episodeId,
        },
      },
      include: {
        episode: {
          select: {
            id: true,
            title: true,
            description: true,
            audioUrl: true,
            duration: true,
            publishedAt: true,
            channel: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
          },
        },
      },
    });
    
    if (!listenHistory) {
      return errorResponse(res, 'Listen history not found for this episode', 404);
    }
    
    const sanitizedHistory = sanitizeListenHistory(listenHistory);
    
    return successResponse(res, {
      history: sanitizedHistory,
    }, 'Listen history retrieved successfully');
  } catch (error) {
    console.error('Get episode listen history error:', error);
    return errorResponse(res, 'Failed to retrieve listen history', 500);
  }
});

// PUT /api/listen-history/:episodeId - Update listen history for specific episode
router.put('/:episodeId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { episodeId } = req.params;
    
    if (!episodeId) {
      return errorResponse(res, 'Episode ID is required', 400);
    }
    
    // Validate request body
    const validation = updateListenHistorySchema.safeParse(req.body);
    if (!validation.success) {
      return errorResponse(res, validation.error.errors[0].message, 400);
    }
    
    const { progressSeconds, completed } = validation.data;
    
    // Check if listen history exists
    const existingHistory = await prisma.listenHistory.findUnique({
      where: {
        userId_episodeId: {
          userId,
          episodeId,
        },
      },
      include: {
        episode: {
          select: { duration: true },
        },
      },
    });
    
    if (!existingHistory) {
      return errorResponse(res, 'Listen history not found for this episode', 404);
    }
    
    // Determine if episode should be marked as completed
    const shouldBeCompleted = completed !== undefined 
      ? completed 
      : isEpisodeCompleted(progressSeconds, existingHistory.episode.duration);
    
    // Update listen history
    const updatedHistory = await prisma.listenHistory.update({
      where: {
        userId_episodeId: {
          userId,
          episodeId,
        },
      },
      data: {
        progressSeconds,
        completed: shouldBeCompleted,
        lastListenedAt: new Date(),
      },
      include: {
        episode: {
          select: {
            id: true,
            title: true,
            description: true,
            audioUrl: true,
            duration: true,
            publishedAt: true,
            channel: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
          },
        },
      },
    });
    
    const sanitizedHistory = sanitizeListenHistory(updatedHistory);
    
    return successResponse(res, {
      history: sanitizedHistory,
    }, 'Listen history updated successfully');
  } catch (error) {
    console.error('Update listen history error:', error);
    return errorResponse(res, 'Failed to update listen history', 500);
  }
});

// DELETE /api/listen-history/:episodeId - Delete listen history for specific episode
router.delete('/:episodeId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { episodeId } = req.params;
    
    if (!episodeId) {
      return errorResponse(res, 'Episode ID is required', 400);
    }
    
    // Check if listen history exists
    const existingHistory = await prisma.listenHistory.findUnique({
      where: {
        userId_episodeId: {
          userId,
          episodeId,
        },
      },
    });
    
    if (!existingHistory) {
      return errorResponse(res, 'Listen history not found for this episode', 404);
    }
    
    // Delete listen history
    await prisma.listenHistory.delete({
      where: {
        userId_episodeId: {
          userId,
          episodeId,
        },
      },
    });
    
    return successResponse(res, null, 'Listen history deleted successfully');
  } catch (error) {
    console.error('Delete listen history error:', error);
    return errorResponse(res, 'Failed to delete listen history', 500);
  }
});

// GET /api/listen-history/stats - Get listen history statistics
router.get('/stats', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    // Get comprehensive statistics
    const [
      totalEpisodes,
      completedEpisodes,
      totalListenTimeResult,
      historyWithEpisodes,
      categoryStats
    ] = await Promise.all([
      // Total episodes listened to
      prisma.listenHistory.count({
        where: { userId },
      }),
      
      // Completed episodes
      prisma.listenHistory.count({
        where: { 
          userId,
          completed: true,
        },
      }),
      
      // Total listen time
      prisma.listenHistory.aggregate({
        where: { userId },
        _sum: {
          progressSeconds: true,
        },
      }),
      
      // History with episode data for progress calculation
      prisma.listenHistory.findMany({
        where: { userId },
        include: {
          episode: {
            select: {
              duration: true,
              channel: {
                select: {
                  category: true,
                },
              },
            },
          },
        },
      }),
      
      // Category statistics
      prisma.listenHistory.findMany({
        where: { userId },
        include: {
          episode: {
            select: {
              channel: {
                select: {
                  category: true,
                },
              },
            },
          },
        },
      }),
    ]);
    
    const totalListenTime = totalListenTimeResult._sum.progressSeconds || 0;
    
    // Calculate average progress
    let averageProgress = 0;
    if (historyWithEpisodes.length > 0) {
      const totalProgress = historyWithEpisodes.reduce((sum, history) => {
        const progress = (history.progressSeconds / history.episode.duration) * 100;
        return sum + Math.min(100, progress);
      }, 0);
      averageProgress = Math.round((totalProgress / historyWithEpisodes.length) * 100) / 100;
    }
    
    // Calculate favorite category
    const categoryCount = new Map<string, number>();
    categoryStats.forEach(history => {
      const category = history.episode.channel.category;
      categoryCount.set(category, (categoryCount.get(category) || 0) + 1);
    });
    
    let favoriteCategory = 'Unknown';
    let maxCount = 0;
    categoryCount.forEach((count, category) => {
      if (count > maxCount) {
        maxCount = count;
        favoriteCategory = category;
      }
    });
    
    // Calculate streak days (simplified version)
    const recentHistory = await prisma.listenHistory.findMany({
      where: { userId },
      select: { lastListenedAt: true },
      orderBy: { lastListenedAt: 'desc' },
      take: 30, // Last 30 entries for streak calculation
    });
    
    let streakDays = 0;
    if (recentHistory.length > 0) {
      const today = new Date();
      const dates = new Set<string>();
      
      recentHistory.forEach(history => {
        const date = new Date(history.lastListenedAt);
        if (date <= today) {
          dates.add(date.toISOString().split('T')[0]);
        }
      });
      
      const sortedDates = Array.from(dates).sort().reverse();
      const todayStr = today.toISOString().split('T')[0];
      
      for (let i = 0; i < sortedDates.length; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(checkDate.getDate() - i);
        const checkDateStr = checkDate.toISOString().split('T')[0];
        
        if (sortedDates.includes(checkDateStr)) {
          streakDays++;
        } else {
          break;
        }
      }
    }
    
    const stats = {
      totalEpisodes,
      completedEpisodes,
      totalListenTime,
      averageProgress,
      streakDays,
      favoriteCategory,
    };
    
    return successResponse(res, { stats }, 'Listen history statistics retrieved successfully');
  } catch (error) {
    console.error('Get listen history stats error:', error);
    return errorResponse(res, 'Failed to retrieve listen history statistics', 500);
  }
});

// DELETE /api/listen-history - Clear all listen history
router.delete('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    
    const deletedCount = await prisma.listenHistory.deleteMany({
      where: { userId },
    });
    
    return successResponse(res, {
      deletedCount: deletedCount.count,
    }, 'All listen history cleared successfully');
  } catch (error) {
    console.error('Clear listen history error:', error);
    return errorResponse(res, 'Failed to clear listen history', 500);
  }
});

// GET /api/listen-history/recent - Get recently listened episodes
router.get('/recent', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const limit = parseInt(req.query.limit as string) || 10;
    
    if (limit > 50) {
      return errorResponse(res, 'Limit cannot exceed 50', 400);
    }
    
    const recentHistory = await prisma.listenHistory.findMany({
      where: { userId },
      include: {
        episode: {
          select: {
            id: true,
            title: true,
            description: true,
            audioUrl: true,
            duration: true,
            publishedAt: true,
            channel: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
          },
        },
      },
      orderBy: { lastListenedAt: 'desc' },
      take: limit,
    });
    
    const sanitizedHistory = recentHistory.map(sanitizeListenHistory);
    
    return successResponse(res, {
      history: sanitizedHistory,
    }, 'Recent listen history retrieved successfully');
  } catch (error) {
    console.error('Get recent listen history error:', error);
    return errorResponse(res, 'Failed to retrieve recent listen history', 500);
  }
});

// Error handling middleware for this router
router.use((error: Error, req: Request, res: Response, next: any) => {
  console.error('Listen History API error:', error);
  return errorResponse(res, 'Internal server error', 500);
});

export default router;