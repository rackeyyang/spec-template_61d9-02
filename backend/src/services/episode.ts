import { getPrismaClient } from '../config/database';
import { EpisodeModel, EpisodeSearchParams, UpdateProgressData, SafeEpisode } from '../models/episode';
import { NotFoundError, ValidationError } from '../middleware/error';
import { calculatePagination, PaginationMeta } from '../utils/response';
import { logger } from '../utils/logger';

export interface EpisodeListResult {
  episodes: SafeEpisode[];
  pagination: PaginationMeta;
}

export interface EpisodeDetailResult {
  episode: SafeEpisode & {
    channel: {
      id: string;
      title: string;
      authorName: string;
      coverImageUrl?: string | null;
    };
    listenProgress?: number;
    relatedEpisodes: SafeEpisode[];
  };
}

export interface ListenProgressResult {
  progress: number;
  completed: boolean;
  updatedAt: Date;
}

export class EpisodeService {
  private prisma = getPrismaClient();

  /**
   * Get episode details with channel info and related episodes
   */
  async getEpisodeById(episodeId: string, userId?: string): Promise<EpisodeDetailResult> {
    try {
      // Get episode with channel info
      const episode = await this.prisma.episode.findUnique({
        where: { id: episodeId },
        include: {
          channel: {
            select: {
              id: true,
              title: true,
              authorName: true,
              coverImageUrl: true,
              isActive: true,
            },
          },
        },
      });

      if (!episode || !episode.channel.isActive) {
        throw new NotFoundError('Episode not found');
      }

      // Get listen progress if user is authenticated
      let listenProgress = 0;
      if (userId) {
        const progress = await this.prisma.listenHistory.findUnique({
          where: {
            userId_episodeId: {
              userId,
              episodeId,
            },
          },
        });
        listenProgress = progress?.progress || 0;
      }

      // Get related episodes from the same channel
      const relatedEpisodes = await this.prisma.episode.findMany({
        where: {
          channelId: episode.channelId,
          id: { not: episodeId },
        },
        orderBy: { publishedAt: 'desc' },
        take: 5,
      });

      const result: EpisodeDetailResult = {
        ...episode,
        listenProgress,
        relatedEpisodes,
      };

      logger.info('Episode details retrieved successfully', {
        episodeId,
        channelId: episode.channelId,
        hasProgress: !!userId,
      });

      return result;
    } catch (error) {
      logger.error('Failed to retrieve episode details', { error, episodeId });
      throw error;
    }
  }

  /**
   * Update user's listen progress for an episode
   */
  async updateListenProgress(
    episodeId: string,
    userId: string,
    progressData: UpdateProgressData
  ): Promise<ListenProgressResult> {
    // Validate progress data
    EpisodeModel.validateProgressData(progressData);

    try {
      // Check if episode exists
      const episode = await this.prisma.episode.findUnique({
        where: { id: episodeId },
        include: {
          channel: {
            select: { isActive: true },
          },
        },
      });

      if (!episode || !episode.channel.isActive) {
        throw new NotFoundError('Episode not found');
      }

      const { progress, completed } = progressData;

      // Upsert listen history
      const listenHistory = await this.prisma.listenHistory.upsert({
        where: {
          userId_episodeId: {
            userId,
            episodeId,
          },
        },
        update: {
          progress,
          completed,
          lastListenAt: new Date(),
        },
        create: {
          userId,
          episodeId,
          progress,
          completed,
          lastListenAt: new Date(),
        },
      });

      logger.info('Listen progress updated successfully', {
        userId,
        episodeId,
        progress,
        completed,
      });

      return {
        progress: listenHistory.progress,
        completed: listenHistory.completed,
        updatedAt: listenHistory.updatedAt,
      };
    } catch (error) {
      logger.error('Failed to update listen progress', { error, episodeId, userId });
      throw error;
    }
  }

  /**
   * Search episodes with filtering and pagination
   */
  async searchEpisodes(params: EpisodeSearchParams): Promise<EpisodeListResult> {
    // Validate search parameters
    EpisodeModel.validateSearchParams(params);

    const {
      search,
      channelId,
      minDuration,
      maxDuration,
      sort = 'publishedAt',
      order = 'desc',
      page = 1,
      limit = 20,
    } = params;

    try {
      // Build where clause
      const where: any = {
        channel: {
          isActive: true,
        },
      };

      if (channelId) {
        where.channelId = channelId;
      }

      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ];
      }

      if (minDuration !== undefined || maxDuration !== undefined) {
        where.duration = {};
        if (minDuration !== undefined) {
          where.duration.gte = minDuration;
        }
        if (maxDuration !== undefined) {
          where.duration.lte = maxDuration;
        }
      }

      // Build order by clause
      const normalizedSort = EpisodeModel.normalizeSortField(sort);
      const orderBy: any = {};
      orderBy[normalizedSort] = order;

      // Calculate pagination
      const skip = (page - 1) * limit;

      // Execute queries
      const [episodes, total] = await Promise.all([
        this.prisma.episode.findMany({
          where,
          include: {
            channel: {
              select: {
                id: true,
                title: true,
                authorName: true,
                coverImageUrl: true,
              },
            },
          },
          orderBy,
          skip,
          take: limit,
        }),
        this.prisma.episode.count({ where }),
      ]);

      // Transform episodes to include channel title
      const transformedEpisodes = episodes.map(episode => ({
        ...episode,
        channelTitle: episode.channel.title,
      }));

      const pagination = calculatePagination(page, limit, total);

      logger.info('Episodes search completed successfully', {
        count: episodes.length,
        total,
        page,
        search,
        channelId,
      });

      return {
        episodes: transformedEpisodes,
        pagination,
      };
    } catch (error) {
      logger.error('Failed to search episodes', { error, params });
      throw error;
    }
  }

  /**
   * Get user's listen history
   */
  async getUserListenHistory(
    userId: string,
    params: { page?: number; limit?: number } = {}
  ): Promise<EpisodeListResult> {
    const { page = 1, limit = 20 } = params;

    try {
      const skip = (page - 1) * limit;

      const [listenHistory, total] = await Promise.all([
        this.prisma.listenHistory.findMany({
          where: { userId },
          include: {
            episode: {
              include: {
                channel: {
                  select: {
                    id: true,
                    title: true,
                    authorName: true,
                    coverImageUrl: true,
                    isActive: true,
                  },
                },
              },
            },
          },
          orderBy: { lastListenAt: 'desc' },
          skip,
          take: limit,
        }),
        this.prisma.listenHistory.count({ where: { userId } }),
      ]);

      // Filter out episodes from inactive channels and transform data
      const episodes = listenHistory
        .filter(history => history.episode.channel.isActive)
        .map(history => ({
          ...history.episode,
          listenProgress: history.progress,
          completed: history.completed,
          lastListenAt: history.lastListenAt,
          channelTitle: history.episode.channel.title,
        }));

      const pagination = calculatePagination(page, limit, total);

      logger.info('User listen history retrieved successfully', {
        userId,
        count: episodes.length,
        total,
      });

      return {
        episodes,
        pagination,
      };
    } catch (error) {
      logger.error('Failed to retrieve user listen history', { error, userId });
      throw error;
    }
  }

  /**
   * Get recently published episodes
   */
  async getRecentEpisodes(limit = 20): Promise<SafeEpisode[]> {
    try {
      const episodes = await this.prisma.episode.findMany({
        where: {
          channel: {
            isActive: true,
          },
        },
        include: {
          channel: {
            select: {
              id: true,
              title: true,
              authorName: true,
              coverImageUrl: true,
            },
          },
        },
        orderBy: { publishedAt: 'desc' },
        take: limit,
      });

      const transformedEpisodes = episodes.map(episode => ({
        ...episode,
        channelTitle: episode.channel.title,
      }));

      logger.info('Recent episodes retrieved successfully', {
        count: episodes.length,
        limit,
      });

      return transformedEpisodes;
    } catch (error) {
      logger.error('Failed to retrieve recent episodes', { error });
      throw error;
    }
  }

  /**
   * Get trending episodes based on recent listen activity
   */
  async getTrendingEpisodes(limit = 20): Promise<SafeEpisode[]> {
    try {
      // Get episodes with most recent listen activity (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const episodes = await this.prisma.episode.findMany({
        where: {
          channel: {
            isActive: true,
          },
          listenHistory: {
            some: {
              lastListenAt: {
                gte: sevenDaysAgo,
              },
            },
          },
        },
        include: {
          channel: {
            select: {
              id: true,
              title: true,
              authorName: true,
              coverImageUrl: true,
            },
          },
          _count: {
            select: {
              listenHistory: {
                where: {
                  lastListenAt: {
                    gte: sevenDaysAgo,
                  },
                },
              },
            },
          },
        },
        orderBy: {
          listenHistory: {
            _count: 'desc',
          },
        },
        take: limit,
      });

      const transformedEpisodes = episodes.map(episode => ({
        ...episode,
        channelTitle: episode.channel.title,
        recentListens: episode._count.listenHistory,
      }));

      logger.info('Trending episodes retrieved successfully', {
        count: episodes.length,
        limit,
      });

      return transformedEpisodes;
    } catch (error) {
      logger.error('Failed to retrieve trending episodes', { error });
      throw error;
    }
  }

  /**
   * Get user's completed episodes
   */
  async getUserCompletedEpisodes(
    userId: string,
    params: { page?: number; limit?: number } = {}
  ): Promise<EpisodeListResult> {
    const { page = 1, limit = 20 } = params;

    try {
      const skip = (page - 1) * limit;

      const [listenHistory, total] = await Promise.all([
        this.prisma.listenHistory.findMany({
          where: {
            userId,
            completed: true,
          },
          include: {
            episode: {
              include: {
                channel: {
                  select: {
                    id: true,
                    title: true,
                    authorName: true,
                    coverImageUrl: true,
                    isActive: true,
                  },
                },
              },
            },
          },
          orderBy: { lastListenAt: 'desc' },
          skip,
          take: limit,
        }),
        this.prisma.listenHistory.count({
          where: {
            userId,
            completed: true,
          },
        }),
      ]);

      // Filter out episodes from inactive channels
      const episodes = listenHistory
        .filter(history => history.episode.channel.isActive)
        .map(history => ({
          ...history.episode,
          completedAt: history.lastListenAt,
          channelTitle: history.episode.channel.title,
        }));

      const pagination = calculatePagination(page, limit, total);

      logger.info('User completed episodes retrieved successfully', {
        userId,
        count: episodes.length,
        total,
      });

      return {
        episodes,
        pagination,
      };
    } catch (error) {
      logger.error('Failed to retrieve user completed episodes', { error, userId });
      throw error;
    }
  }

  /**
   * Get episode statistics for a user
   */
  async getUserEpisodeStats(userId: string): Promise<{
    totalListened: number;
    totalCompleted: number;
    totalListenTime: number;
    averageProgress: number;
  }> {
    try {
      const [totalListened, totalCompleted, listenHistory] = await Promise.all([
        this.prisma.listenHistory.count({
          where: { userId },
        }),
        this.prisma.listenHistory.count({
          where: {
            userId,
            completed: true,
          },
        }),
        this.prisma.listenHistory.findMany({
          where: { userId },
          select: {
            progress: true,
          },
        }),
      ]);

      const totalListenTime = listenHistory.reduce((sum, history) => sum + history.progress, 0);
      const averageProgress = totalListened > 0 
        ? Math.round(totalListenTime / totalListened) 
        : 0;

      const stats = {
        totalListened,
        totalCompleted,
        totalListenTime,
        averageProgress,
      };

      logger.info('User episode stats retrieved successfully', {
        userId,
        stats,
      });

      return stats;
    } catch (error) {
      logger.error('Failed to retrieve user episode stats', { error, userId });
      throw error;
    }
  }
}