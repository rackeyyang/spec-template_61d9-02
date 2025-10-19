import { Router } from 'express';
import { ChannelService } from '../services/channel';
import { asyncHandler } from '../middleware/error';
import { authenticateToken, optionalAuth, AuthenticatedRequest } from '../middleware/auth';
import { sendSuccess, sendCreated, sendError, parsePaginationParams } from '../utils/response';
import { logger } from '../utils/logger';

const router = Router();
const channelService = new ChannelService();

/**
 * GET /api/channels
 * 获取频道列表，支持搜索、过滤和分页
 */
router.get('/', asyncHandler(async (req, res) => {
  try {
    const {
      search,
      category,
      sort = 'createdAt',
      order = 'desc',
    } = req.query;

    const { page, limit } = parsePaginationParams(req.query);

    const result = await channelService.getChannels({
      search: search as string,
      category: category as string,
      sort: sort as string,
      order: order as 'asc' | 'desc',
      page,
      limit,
    });

    logger.info('频道列表获取成功', {
      count: result.channels.length,
      total: result.pagination.total,
      page,
      search,
      category,
    });

    sendSuccess(res, result.channels, '频道列表获取成功', 200, result.pagination);
  } catch (error) {
    logger.error('频道列表获取失败', { error, query: req.query });
    throw error;
  }
}));

/**
 * GET /api/channels/popular
 * 获取热门频道
 */
router.get('/popular', asyncHandler(async (req, res) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit || 10), 10), 50);
    
    const channels = await channelService.getPopularChannels(limit);

    logger.info('热门频道获取成功', { count: channels.length });

    sendSuccess(res, channels, '热门频道获取成功');
  } catch (error) {
    logger.error('热门频道获取失败', { error });
    throw error;
  }
}));

/**
 * GET /api/channels/recent
 * 获取最近更新的频道
 */
router.get('/recent', asyncHandler(async (req, res) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit || 10), 10), 50);
    
    const channels = await channelService.getRecentlyUpdatedChannels(limit);

    logger.info('最近更新频道获取成功', { count: channels.length });

    sendSuccess(res, channels, '最近更新频道获取成功');
  } catch (error) {
    logger.error('最近更新频道获取失败', { error });
    throw error;
  }
}));

/**
 * GET /api/channels/categories/:category
 * 根据分类获取频道
 */
router.get('/categories/:category', asyncHandler(async (req, res) => {
  try {
    const { category } = req.params;
    const limit = Math.min(parseInt(String(req.query.limit || 20), 10), 50);
    
    const channels = await channelService.getChannelsByCategory(category, limit);

    logger.info('分类频道获取成功', { category, count: channels.length });

    sendSuccess(res, channels, `${category}分类频道获取成功`);
  } catch (error) {
    logger.error('分类频道获取失败', { error, category: req.params.category });
    throw error;
  }
}));

/**
 * GET /api/channels/search
 * 高级搜索频道
 */
router.get('/search', asyncHandler(async (req, res) => {
  try {
    const { q: query } = req.query;
    
    if (!query || typeof query !== 'string') {
      return sendError(res, '搜索关键词不能为空', 400);
    }

    const filters = {
      categories: req.query.categories ? String(req.query.categories).split(',') : undefined,
      minSubscribers: req.query.minSubscribers ? parseInt(String(req.query.minSubscribers), 10) : undefined,
      maxSubscribers: req.query.maxSubscribers ? parseInt(String(req.query.maxSubscribers), 10) : undefined,
      hasEpisodes: req.query.hasEpisodes === 'true',
    };

    const channels = await channelService.searchChannels(query, filters);

    logger.info('频道搜索完成', { query, filters, count: channels.length });

    sendSuccess(res, channels, '频道搜索完成');
  } catch (error) {
    logger.error('频道搜索失败', { error, query: req.query });
    throw error;
  }
}));

/**
 * GET /api/channels/:id
 * 获取频道详情，包括节目列表
 */
router.get('/:id', optionalAuth, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    
    // 解析节目分页参数
    const episodePage = parseInt(String(req.query.episodePage || 1), 10);
    const episodeLimit = Math.min(parseInt(String(req.query.episodeLimit || 20), 10), 50);

    const result = await channelService.getChannelById(id, userId, {
      page: episodePage,
      limit: episodeLimit,
    });

    logger.info('频道详情获取成功', {
      channelId: id,
      episodeCount: result.episodes.length,
      isAuthenticated: !!userId,
      isSubscribed: result.isSubscribed,
    });

    sendSuccess(res, result, '频道详情获取成功');
  } catch (error) {
    logger.error('频道详情获取失败', { error, channelId: req.params.id });
    throw error;
  }
}));

/**
 * POST /api/channels/:id/subscribe
 * 订阅频道（需要认证）
 */
router.post('/:id/subscribe', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return sendError(res, '用户ID未找到', 400);
    }

    const result = await channelService.subscribeToChannel(id, userId);

    logger.info('频道订阅成功', {
      channelId: id,
      userId,
      subscriptionId: result.subscription.id,
    });

    sendCreated(res, result, '订阅成功');
  } catch (error) {
    logger.error('频道订阅失败', { error, channelId: req.params.id, userId: req.user?.id });
    throw error;
  }
}));

/**
 * DELETE /api/channels/:id/subscribe
 * 取消订阅频道（需要认证）
 */
router.delete('/:id/subscribe', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return sendError(res, '用户ID未找到', 400);
    }

    await channelService.unsubscribeFromChannel(id, userId);

    logger.info('频道取消订阅成功', {
      channelId: id,
      userId,
    });

    sendSuccess(res, null, '取消订阅成功');
  } catch (error) {
    logger.error('频道取消订阅失败', { error, channelId: req.params.id, userId: req.user?.id });
    throw error;
  }
}));

/**
 * GET /api/channels/user/subscriptions
 * 获取用户订阅的频道列表（需要认证）
 */
router.get('/user/subscriptions', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return sendError(res, '用户ID未找到', 400);
    }

    const { page, limit } = parsePaginationParams(req.query);

    const result = await channelService.getUserSubscriptions(userId, { page, limit });

    logger.info('用户订阅频道获取成功', {
      userId,
      count: result.channels.length,
      total: result.pagination.total,
    });

    sendSuccess(res, result.channels, '订阅频道获取成功', 200, result.pagination);
  } catch (error) {
    logger.error('用户订阅频道获取失败', { error, userId: req.user?.id });
    throw error;
  }
}));

export default router;