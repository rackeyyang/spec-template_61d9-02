import express from 'express';
import { FavoriteService } from '../services/favorite';
import { authenticateToken } from '../middleware/auth';
import { ApiResponse } from '../utils/response';
import { logger } from '../utils/logger';
import {
  validateFavoriteData,
  validateFavoriteFilters,
  validateFavoriteSort,
  validateBulkFavoriteOperation,
  FavoriteNotFoundError,
  EpisodeNotFoundError,
  DuplicateFavoriteError,
  FavoriteAccessDeniedError,
  FavoriteLimitExceededError,
  formatFavoriteWithEpisodeForAPI,
} from '../models/favorite';

const router = express.Router();

/**
 * @route POST /api/favorites
 * @desc Add episode to favorites
 * @access Private
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const favoriteData = validateFavoriteData({
      ...req.body,
      userId: req.user!.userId,
    });

    const favorite = await FavoriteService.addToFavorites(favoriteData);

    logger.info('Episode added to favorites', {
      userId: req.user!.userId,
      episodeId: favoriteData.episodeId,
      favoriteId: favorite.id,
    });

    res.status(201).json(ApiResponse.success(favorite, 'Episode added to favorites'));
  } catch (error: any) {
    logger.error('Failed to add to favorites', {
      userId: req.user!.userId,
      error: error.message,
      body: req.body,
    });

    if (error instanceof EpisodeNotFoundError) {
      return res.status(404).json(ApiResponse.error('Episode not found', 'EPISODE_NOT_FOUND'));
    }

    if (error instanceof DuplicateFavoriteError) {
      return res.status(409).json(ApiResponse.error('Episode is already in favorites', 'DUPLICATE_FAVORITE'));
    }

    if (error instanceof FavoriteLimitExceededError) {
      return res.status(400).json(ApiResponse.error('Maximum favorites limit exceeded', 'LIMIT_EXCEEDED'));
    }

    res.status(400).json(ApiResponse.error(error.message || 'Failed to add to favorites'));
  }
});

/**
 * @route GET /api/favorites
 * @desc Get user favorites with pagination and filtering
 * @access Private
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    // Parse filters
    let filters;
    try {
      filters = validateFavoriteFilters({
        category: req.query.category,
        channelId: req.query.channelId,
        duration: req.query.minDuration || req.query.maxDuration ? {
          min: req.query.minDuration ? parseInt(req.query.minDuration as string) : undefined,
          max: req.query.maxDuration ? parseInt(req.query.maxDuration as string) : undefined,
        } : undefined,
        favoritedAfter: req.query.favoritedAfter ? new Date(req.query.favoritedAfter as string) : undefined,
        favoritedBefore: req.query.favoritedBefore ? new Date(req.query.favoritedBefore as string) : undefined,
        search: req.query.search as string,
      });
    } catch (filterError) {
      return res.status(400).json(ApiResponse.error('Invalid filter parameters'));
    }

    // Parse sort
    let sort;
    try {
      sort = validateFavoriteSort({
        field: req.query.sortField || 'favoritedAt',
        order: req.query.sortOrder || 'desc',
      });
    } catch (sortError) {
      return res.status(400).json(ApiResponse.error('Invalid sort parameters'));
    }

    const result = await FavoriteService.getUserFavorites(
      req.user!.userId,
      page,
      limit,
      filters,
      sort
    );

    const formattedFavorites = result.favorites.map(formatFavoriteWithEpisodeForAPI);

    res.json(ApiResponse.success({
      favorites: formattedFavorites,
      pagination: {
        page,
        limit,
        total: result.total,
        hasMore: result.hasMore,
      },
    }));
  } catch (error: any) {
    logger.error('Failed to fetch favorites', {
      userId: req.user!.userId,
      error: error.message,
      query: req.query,
    });

    res.status(500).json(ApiResponse.error('Failed to fetch favorites'));
  }
});

/**
 * @route GET /api/favorites/stats
 * @desc Get user favorite statistics
 * @access Private
 */
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const stats = await FavoriteService.getUserFavoriteStats(req.user!.userId);

    res.json(ApiResponse.success(stats));
  } catch (error: any) {
    logger.error('Failed to fetch favorite stats', {
      userId: req.user!.userId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to fetch favorite statistics'));
  }
});

/**
 * @route GET /api/favorites/recent
 * @desc Get recently favorited episodes
 * @access Private
 */
router.get('/recent', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    const recentFavorites = await FavoriteService.getRecentlyFavorited(
      req.user!.userId,
      limit
    );

    const formattedFavorites = recentFavorites.map(formatFavoriteWithEpisodeForAPI);

    res.json(ApiResponse.success(formattedFavorites));
  } catch (error: any) {
    logger.error('Failed to fetch recent favorites', {
      userId: req.user!.userId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to fetch recent favorites'));
  }
});

/**
 * @route GET /api/favorites/recommendations
 * @desc Get recommended episodes based on user favorites
 * @access Private
 */
router.get('/recommendations', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    const recommendations = await FavoriteService.getRecommendedEpisodes(
      req.user!.userId,
      limit
    );

    res.json(ApiResponse.success(recommendations));
  } catch (error: any) {
    logger.error('Failed to fetch favorite recommendations', {
      userId: req.user!.userId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to fetch recommendations'));
  }
});

/**
 * @route GET /api/favorites/summary
 * @desc Get favorites summary for dashboard
 * @access Private
 */
router.get('/summary', authenticateToken, async (req, res) => {
  try {
    const summary = await FavoriteService.getFavoritesSummary(req.user!.userId);

    res.json(ApiResponse.success(summary));
  } catch (error: any) {
    logger.error('Failed to fetch favorites summary', {
      userId: req.user!.userId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to fetch favorites summary'));
  }
});

/**
 * @route GET /api/favorites/category/:category
 * @desc Get favorites by category
 * @access Private
 */
router.get('/category/:category', authenticateToken, async (req, res) => {
  try {
    const category = req.params.category;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const favorites = await FavoriteService.getFavoritesByCategory(
      req.user!.userId,
      category,
      limit
    );

    const formattedFavorites = favorites.map(formatFavoriteWithEpisodeForAPI);

    res.json(ApiResponse.success(formattedFavorites));
  } catch (error: any) {
    logger.error('Failed to fetch favorites by category', {
      userId: req.user!.userId,
      category: req.params.category,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to fetch favorites by category'));
  }
});

/**
 * @route GET /api/favorites/channel/:channelId
 * @desc Get favorites by channel
 * @access Private
 */
router.get('/channel/:channelId', authenticateToken, async (req, res) => {
  try {
    const channelId = req.params.channelId;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const favorites = await FavoriteService.getFavoritesByChannel(
      req.user!.userId,
      channelId,
      limit
    );

    const formattedFavorites = favorites.map(formatFavoriteWithEpisodeForAPI);

    res.json(ApiResponse.success(formattedFavorites));
  } catch (error: any) {
    logger.error('Failed to fetch favorites by channel', {
      userId: req.user!.userId,
      channelId: req.params.channelId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to fetch favorites by channel'));
  }
});

/**
 * @route GET /api/favorites/search
 * @desc Search favorites
 * @access Private
 */
router.get('/search', authenticateToken, async (req, res) => {
  try {
    const query = req.query.q as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    if (!query) {
      return res.status(400).json(ApiResponse.error('Search query is required'));
    }

    const result = await FavoriteService.searchFavorites(
      req.user!.userId,
      query,
      page,
      limit
    );

    const formattedFavorites = result.favorites.map(formatFavoriteWithEpisodeForAPI);

    res.json(ApiResponse.success({
      favorites: formattedFavorites,
      pagination: {
        page,
        limit,
        total: result.total,
        hasMore: result.hasMore,
      },
    }));
  } catch (error: any) {
    logger.error('Failed to search favorites', {
      userId: req.user!.userId,
      query: req.query.q,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to search favorites'));
  }
});

/**
 * @route DELETE /api/favorites/:id
 * @desc Remove from favorites by favorite ID
 * @access Private
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const favoriteId = req.params.id;

    await FavoriteService.removeFromFavorites(favoriteId, req.user!.userId);

    logger.info('Episode removed from favorites', {
      userId: req.user!.userId,
      favoriteId,
    });

    res.json(ApiResponse.success(null, 'Episode removed from favorites'));
  } catch (error: any) {
    logger.error('Failed to remove from favorites', {
      userId: req.user!.userId,
      favoriteId: req.params.id,
      error: error.message,
    });

    if (error instanceof FavoriteNotFoundError) {
      return res.status(404).json(ApiResponse.error('Favorite not found', 'FAVORITE_NOT_FOUND'));
    }

    if (error instanceof FavoriteAccessDeniedError) {
      return res.status(403).json(ApiResponse.error('Access denied to this favorite', 'ACCESS_DENIED'));
    }

    res.status(500).json(ApiResponse.error('Failed to remove from favorites'));
  }
});

/**
 * @route DELETE /api/favorites/episode/:episodeId
 * @desc Remove from favorites by episode ID
 * @access Private
 */
router.delete('/episode/:episodeId', authenticateToken, async (req, res) => {
  try {
    const episodeId = req.params.episodeId;

    await FavoriteService.removeFromFavoritesByEpisode(episodeId, req.user!.userId);

    logger.info('Episode removed from favorites by episode ID', {
      userId: req.user!.userId,
      episodeId,
    });

    res.json(ApiResponse.success(null, 'Episode removed from favorites'));
  } catch (error: any) {
    logger.error('Failed to remove from favorites by episode ID', {
      userId: req.user!.userId,
      episodeId: req.params.episodeId,
      error: error.message,
    });

    if (error instanceof FavoriteNotFoundError) {
      return res.status(404).json(ApiResponse.error('Episode not in favorites', 'FAVORITE_NOT_FOUND'));
    }

    res.status(500).json(ApiResponse.error('Failed to remove from favorites'));
  }
});

/**
 * @route GET /api/favorites/check/:episodeId
 * @desc Check if episode is favorited by user
 * @access Private
 */
router.get('/check/:episodeId', authenticateToken, async (req, res) => {
  try {
    const episodeId = req.params.episodeId;
    const isFavorited = await FavoriteService.isEpisodeFavorited(
      req.user!.userId,
      episodeId
    );

    res.json(ApiResponse.success({ isFavorited }));
  } catch (error: any) {
    logger.error('Failed to check favorite status', {
      userId: req.user!.userId,
      episodeId: req.params.episodeId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to check favorite status'));
  }
});

/**
 * @route POST /api/favorites/bulk
 * @desc Bulk add episodes to favorites
 * @access Private
 */
router.post('/bulk', authenticateToken, async (req, res) => {
  try {
    const operation = validateBulkFavoriteOperation(req.body);
    const result = await FavoriteService.bulkAddToFavorites(req.user!.userId, operation);

    logger.info('Bulk favorite completed', {
      userId: req.user!.userId,
      successful: result.successful.length,
      failed: result.failed.length,
    });

    res.json(ApiResponse.success(result, 'Bulk favorite operation completed'));
  } catch (error: any) {
    logger.error('Failed to bulk add to favorites', {
      userId: req.user!.userId,
      error: error.message,
      body: req.body,
    });

    res.status(400).json(ApiResponse.error(error.message || 'Failed to bulk add to favorites'));
  }
});

/**
 * @route DELETE /api/favorites/bulk
 * @desc Bulk remove episodes from favorites
 * @access Private
 */
router.delete('/bulk', authenticateToken, async (req, res) => {
  try {
    const { episodeIds } = req.body;
    
    if (!Array.isArray(episodeIds) || episodeIds.length === 0) {
      return res.status(400).json(ApiResponse.error('Episode IDs array is required'));
    }

    const result = await FavoriteService.bulkRemoveFromFavorites(req.user!.userId, episodeIds);

    logger.info('Bulk unfavorite completed', {
      userId: req.user!.userId,
      successful: result.successful.length,
      failed: result.failed.length,
    });

    res.json(ApiResponse.success(result, 'Bulk unfavorite operation completed'));
  } catch (error: any) {
    logger.error('Failed to bulk remove from favorites', {
      userId: req.user!.userId,
      error: error.message,
      body: req.body,
    });

    res.status(500).json(ApiResponse.error('Failed to bulk remove from favorites'));
  }
});

/**
 * @route GET /api/favorites/export
 * @desc Export user favorites
 * @access Private
 */
router.get('/export', authenticateToken, async (req, res) => {
  try {
    const exportData = await FavoriteService.exportUserFavorites(req.user!.userId);

    logger.info('Favorites exported', {
      userId: req.user!.userId,
      count: exportData.totalCount,
    });

    // Set headers for file download
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="favorites.json"');
    
    res.json(exportData);
  } catch (error: any) {
    logger.error('Failed to export favorites', {
      userId: req.user!.userId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to export favorites'));
  }
});

export default router;