import { Router } from 'express';
import { EpisodeService } from '../services/episode';
import { asyncHandler } from '../middleware/error';
import { authenticateToken, optionalAuth, AuthenticatedRequest } from '../middleware/auth';
import { sendSuccess, sendError, parsePaginationParams } from '../utils/response';
import { logger } from '../utils/logger';

const router = Router();
const episodeService = new EpisodeService();

/**
 * GET /api/episodes
 * 搜索节目，支持过滤和分页
 */
router.get('/', asyncHandler(async (req, res) => {
  try {
    const {
      search,
      channelId,
      minDuration,
      maxDuration,
      sort = 'publishedAt',
      order = 'desc',
    } = req.query;

    const { page, limit } = parsePaginationParams(req.query);

    const result = await episodeService.searchEpisodes({
      search: search as string,
      channelId: channelId as string,
      minDuration: minDuration ? parseInt(String(minDuration), 10) : undefined,
      maxDuration: maxDuration ? parseInt(String(maxDuration), 10) : undefined,
      sort: sort as string,
      order: order as 'asc' | 'desc',
      page,
      limit,
    });

    logger.info('节目搜索完成', {
      count: result.episodes.length,
      total: result.pagination.total,
      page,
      search,
      channelId,
    });

    sendSuccess(res, result.episodes, '节目搜索完成', 200, result.pagination);
  } catch (error) {
    logger.error('节目搜索失败', { error, query: req.query });
    throw error;
  }
}));

/**
 * GET /api/episodes/recent
 * 获取最新发布的节目
 */
router.get('/recent', asyncHandler(async (req, res) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit || 20), 10), 50);
    
    const episodes = await episodeService.getRecentEpisodes(limit);

    logger.info('最新节目获取成功', { count: episodes.length });

    sendSuccess(res, episodes, '最新节目获取成功');
  } catch (error) {
    logger.error('最新节目获取失败', { error });
    throw error;
  }
}));

/**
 * GET /api/episodes/trending
 * 获取热门节目（基于最近收听活动）
 */
router.get('/trending', asyncHandler(async (req, res) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit || 20), 10), 50);
    
    const episodes = await episodeService.getTrendingEpisodes(limit);

    logger.info('热门节目获取成功', { count: episodes.length });

    sendSuccess(res, episodes, '热门节目获取成功');
  } catch (error) {
    logger.error('热门节目获取失败', { error });
    throw error;
  }
}));

/**
 * GET /api/episodes/:id
 * 获取节目详情，包括频道信息和相关节目
 */
router.get('/:id', optionalAuth, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const episode = await episodeService.getEpisodeById(id, userId);

    logger.info('节目详情获取成功', {
      episodeId: id,
      channelId: episode.channel.id,
      hasProgress: !!userId && episode.listenProgress !== undefined,
    });

    sendSuccess(res, episode, '节目详情获取成功');
  } catch (error) {
    logger.error('节目详情获取失败', { error, episodeId: req.params.id });
    throw error;
  }
}));

/**
 * POST /api/episodes/:id/progress
 * 更新节目收听进度（需要认证）
 */
router.post('/:id/progress', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return sendError(res, '用户ID未找到', 400);
    }

    const { progress, completed } = req.body;

    if (progress === undefined || completed === undefined) {
      return sendError(res, '进度和完成状态都是必需的', 400);
    }

    const result = await episodeService.updateListenProgress(id, userId, {
      progress: parseInt(String(progress), 10),
      completed: Boolean(completed),
    });

    logger.info('收听进度更新成功', {
      episodeId: id,
      userId,
      progress: result.progress,
      completed: result.completed,
    });

    sendSuccess(res, result, '收听进度更新成功');
  } catch (error) {
    logger.error('收听进度更新失败', { error, episodeId: req.params.id, userId: req.user?.id });
    throw error;
  }
}));

/**
 * GET /api/episodes/user/history
 * 获取用户收听历史（需要认证）
 */
router.get('/user/history', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return sendError(res, '用户ID未找到', 400);
    }

    const { page, limit } = parsePaginationParams(req.query);

    const result = await episodeService.getUserListenHistory(userId, { page, limit });

    logger.info('用户收听历史获取成功', {
      userId,
      count: result.episodes.length,
      total: result.pagination.total,
    });

    sendSuccess(res, result.episodes, '收听历史获取成功', 200, result.pagination);
  } catch (error) {
    logger.error('用户收听历史获取失败', { error, userId: req.user?.id });
    throw error;
  }
}));

/**
 * GET /api/episodes/user/completed
 * 获取用户已完成的节目（需要认证）
 */
router.get('/user/completed', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return sendError(res, '用户ID未找到', 400);
    }

    const { page, limit } = parsePaginationParams(req.query);

    const result = await episodeService.getUserCompletedEpisodes(userId, { page, limit });

    logger.info('用户已完成节目获取成功', {
      userId,
      count: result.episodes.length,
      total: result.pagination.total,
    });

    sendSuccess(res, result.episodes, '已完成节目获取成功', 200, result.pagination);
  } catch (error) {
    logger.error('用户已完成节目获取失败', { error, userId: req.user?.id });
    throw error;
  }
}));

/**
 * GET /api/episodes/user/stats
 * 获取用户节目统计信息（需要认证）
 */
router.get('/user/stats', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return sendError(res, '用户ID未找到', 400);
    }

    const stats = await episodeService.getUserEpisodeStats(userId);

    logger.info('用户节目统计获取成功', {
      userId,
      stats,
    });

    sendSuccess(res, stats, '用户统计获取成功');
  } catch (error) {
    logger.error('用户节目统计获取失败', { error, userId: req.user?.id });
    throw error;
  }
}));

export default router;