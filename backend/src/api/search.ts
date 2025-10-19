import { Router } from 'express';
import { ChannelService } from '../services/channel';
import { EpisodeService } from '../services/episode';
import { asyncHandler } from '../middleware/error';
import { sendSuccess, sendError } from '../utils/response';
import { logger } from '../utils/logger';

const router = Router();
const channelService = new ChannelService();
const episodeService = new EpisodeService();

/**
 * GET /api/search
 * 全局搜索，同时搜索频道和节目
 */
router.get('/', asyncHandler(async (req, res) => {
  try {
    const { q: query, type } = req.query;

    if (!query || typeof query !== 'string') {
      return sendError(res, '搜索关键词不能为空', 400);
    }

    if (query.length < 2) {
      return sendError(res, '搜索关键词至少需要2个字符', 400);
    }

    const searchType = type as string;
    const limit = Math.min(parseInt(String(req.query.limit || 10), 10), 20);

    let result: any = {};

    if (!searchType || searchType === 'all') {
      // 搜索所有类型
      const [channels, episodes] = await Promise.all([
        channelService.searchChannels(query, { hasEpisodes: true }),
        episodeService.searchEpisodes({
          search: query,
          limit: limit,
          page: 1,
        }),
      ]);

      result = {
        channels: channels.slice(0, limit),
        episodes: episodes.episodes.slice(0, limit),
        total: {
          channels: channels.length,
          episodes: episodes.pagination.total,
        },
      };
    } else if (searchType === 'channels') {
      // 只搜索频道
      const channels = await channelService.searchChannels(query, {
        hasEpisodes: true,
      });

      result = {
        channels: channels.slice(0, limit * 2), // 频道搜索时返回更多结果
        total: {
          channels: channels.length,
        },
      };
    } else if (searchType === 'episodes') {
      // 只搜索节目
      const episodes = await episodeService.searchEpisodes({
        search: query,
        limit: limit * 2, // 节目搜索时返回更多结果
        page: 1,
      });

      result = {
        episodes: episodes.episodes,
        total: {
          episodes: episodes.pagination.total,
        },
      };
    } else {
      return sendError(res, '无效的搜索类型，支持的类型：all, channels, episodes', 400);
    }

    logger.info('全局搜索完成', {
      query,
      type: searchType || 'all',
      channelCount: result.channels?.length || 0,
      episodeCount: result.episodes?.length || 0,
    });

    sendSuccess(res, result, '搜索完成');
  } catch (error) {
    logger.error('全局搜索失败', { error, query: req.query });
    throw error;
  }
}));

/**
 * GET /api/search/suggestions
 * 获取搜索建议
 */
router.get('/suggestions', asyncHandler(async (req, res) => {
  try {
    const { q: query } = req.query;

    if (!query || typeof query !== 'string') {
      return sendError(res, '搜索关键词不能为空', 400);
    }

    if (query.length < 2) {
      return sendSuccess(res, [], '搜索建议');
    }

    // 获取频道和节目的标题作为建议
    const [channels, episodes] = await Promise.all([
      channelService.searchChannels(query, { hasEpisodes: true }),
      episodeService.searchEpisodes({
        search: query,
        limit: 5,
        page: 1,
      }),
    ]);

    // 提取建议词
    const suggestions = new Set<string>();

    // 从频道标题中提取建议
    channels.slice(0, 5).forEach(channel => {
      const words = channel.title.toLowerCase().split(/\s+/);
      words.forEach(word => {
        if (word.includes(query.toLowerCase()) && word.length > 2) {
          suggestions.add(word);
        }
      });
      
      // 添加完整标题作为建议
      if (channel.title.toLowerCase().includes(query.toLowerCase())) {
        suggestions.add(channel.title);
      }
    });

    // 从节目标题中提取建议
    episodes.episodes.slice(0, 5).forEach(episode => {
      const words = episode.title.toLowerCase().split(/\s+/);
      words.forEach(word => {
        if (word.includes(query.toLowerCase()) && word.length > 2) {
          suggestions.add(word);
        }
      });
      
      // 添加完整标题作为建议
      if (episode.title.toLowerCase().includes(query.toLowerCase())) {
        suggestions.add(episode.title);
      }
    });

    // 转换为数组并限制数量
    const suggestionList = Array.from(suggestions).slice(0, 10);

    logger.info('搜索建议获取成功', {
      query,
      suggestionCount: suggestionList.length,
    });

    sendSuccess(res, suggestionList, '搜索建议获取成功');
  } catch (error) {
    logger.error('搜索建议获取失败', { error, query: req.query });
    throw error;
  }
}));

/**
 * GET /api/search/popular
 * 获取热门搜索词
 */
router.get('/popular', asyncHandler(async (req, res) => {
  try {
    // 这里可以从缓存或数据库中获取热门搜索词
    // 暂时返回一些预定义的热门搜索词
    const popularSearches = [
      '科技',
      '商业',
      '教育',
      '创业',
      '投资',
      '人工智能',
      '区块链',
      '健康',
      '心理学',
      '历史',
      '文学',
      '音乐',
      '电影',
      '旅行',
      '美食',
    ];

    logger.info('热门搜索词获取成功', {
      count: popularSearches.length,
    });

    sendSuccess(res, popularSearches, '热门搜索词获取成功');
  } catch (error) {
    logger.error('热门搜索词获取失败', { error });
    throw error;
  }
}));

/**
 * GET /api/search/categories
 * 获取所有可用的分类
 */
router.get('/categories', asyncHandler(async (req, res) => {
  try {
    // 从ChannelModel获取所有有效分类
    const { ChannelModel } = await import('../models/channel');
    const categories = ChannelModel.getValidCategories();

    // 添加中文显示名称
    const categoriesWithNames = categories.map(category => ({
      value: category,
      label: ChannelModel.getCategoryDisplayName(category, 'zh-CN'),
      labelEn: ChannelModel.getCategoryDisplayName(category, 'en'),
    }));

    logger.info('分类列表获取成功', {
      count: categoriesWithNames.length,
    });

    sendSuccess(res, categoriesWithNames, '分类列表获取成功');
  } catch (error) {
    logger.error('分类列表获取失败', { error });
    throw error;
  }
}));

/**
 * POST /api/search/log
 * 记录搜索日志（用于分析热门搜索词）
 */
router.post('/log', asyncHandler(async (req, res) => {
  try {
    const { query, type, resultCount } = req.body;

    if (!query || typeof query !== 'string') {
      return sendError(res, '搜索关键词不能为空', 400);
    }

    // 这里可以将搜索日志存储到数据库或分析服务中
    // 暂时只记录到日志中
    logger.info('搜索日志记录', {
      query,
      type: type || 'all',
      resultCount: resultCount || 0,
      timestamp: new Date().toISOString(),
      userAgent: req.get('User-Agent'),
      ip: req.ip,
    });

    sendSuccess(res, { logged: true }, '搜索日志记录成功');
  } catch (error) {
    logger.error('搜索日志记录失败', { error, body: req.body });
    throw error;
  }
}));

export default router;