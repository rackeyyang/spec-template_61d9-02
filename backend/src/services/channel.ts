import { getPrismaClient } from '../config/database';
import { ChannelModel, ChannelSearchParams, SafeChannel } from '../models/channel';
import { NotFoundError, ValidationError } from '../middleware/error';
import { calculatePagination, PaginationMeta } from '../utils/response';
import { logger } from '../utils/logger';

export interface ChannelListResult {
  channels: SafeChannel[];
  pagination: PaginationMeta;
}

export interface ChannelDetailResult {
  channel: SafeChannel;
  episodes: any[];
  episodePagination?: PaginationMeta;
  isSubscribed?: boolean;
}

export interface SubscriptionResult {
  subscription: {
    id: string;
    userId: string;
    channelId: string;
    createdAt: Date;
  };
}

export class ChannelService {
  private prisma = getPrismaClient();

  /**
   * Get paginated list of channels with filtering and sorting
   */
  async getChannels(params: ChannelSearchParams): Promise<ChannelListResult> {
    // Validate search parameters
    ChannelModel.validateSearchParams(params);

    const {
      search,
      category,
      sort = 'createdAt',
      order = 'desc',
      page = 1,
      limit = 20,
    } = params;

    try {
      // Build where clause
      const where: any = {
        isActive: true,
      };

      if (category) {
        where.category = category;
      }

      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { authorName: { contains: search, mode: 'insensitive' } },
        ];
      }

      // Build order by clause
      const normalizedSort = ChannelModel.normalizeSortField(sort);
      const orderBy: any = {};
      orderBy[normalizedSort] = order;

      // Calculate pagination
      const skip = (page - 1) * limit;

      // Execute queries
      const [channels, total] = await Promise.all([
        this.prisma.podcastChannel.findMany({
          where,
          orderBy,
          skip,
          take: limit,
        }),
        this.prisma.podcastChannel.count({ where }),
      ]);

      // Sanitize channel data
      const sanitizedChannels = channels.map(channel => 
        ChannelModel.sanitizeChannelData(channel)
      );

      const pagination = calculatePagination(page, limit, total);

      logger.info('Channels retrieved successfully', {
        count: channels.length,
        total,
        page,
        search,
        category,
      });

      return {
        channels: sanitizedChannels,
        pagination,
      };
    } catch (error) {
      logger.error('Failed to retrieve channels', { error, params });
      throw error;
    }
  }

  /**
   * Get channel details with episodes
   */
  async getChannelById(
    channelId: string,
    userId?: string,
    episodeParams: { page?: number; limit?: number } = {}
  ): Promise<ChannelDetailResult> {
    const { page = 1, limit = 20 } = episodeParams;

    try {
      // Get channel
      const channel = await this.prisma.podcastChannel.findUnique({
        where: {
          id: channelId,
          isActive: true,
        },
      });

      if (!channel) {
        throw new NotFoundError('Channel not found');
      }

      // Get episodes with pagination
      const episodeSkip = (page - 1) * limit;
      
      const [episodes, episodeTotal] = await Promise.all([
        this.prisma.episode.findMany({
          where: { channelId },
          orderBy: { publishedAt: 'desc' },
          skip: episodeSkip,
          take: limit,
        }),
        this.prisma.episode.count({ where: { channelId } }),
      ]);

      // Check subscription status if user is authenticated
      let isSubscribed = false;
      if (userId) {
        const subscription = await this.prisma.subscription.findUnique({
          where: {
            userId_channelId: {
              userId,
              channelId,
            },
          },
        });
        isSubscribed = !!subscription;
      }

      const result: ChannelDetailResult = {
        channel: ChannelModel.sanitizeChannelData(channel),
        episodes,
        isSubscribed,
      };

      // Add episode pagination if there are multiple pages
      if (episodeTotal > limit) {
        result.episodePagination = calculatePagination(page, limit, episodeTotal);
      }

      logger.info('Channel details retrieved successfully', {
        channelId,
        episodeCount: episodes.length,
        isSubscribed,
      });

      return result;
    } catch (error) {
      logger.error('Failed to retrieve channel details', { error, channelId });
      throw error;
    }
  }

  /**
   * Subscribe user to channel
   */
  async subscribeToChannel(channelId: string, userId: string): Promise<SubscriptionResult> {
    try {
      // Check if channel exists
      const channel = await this.prisma.podcastChannel.findUnique({
        where: { id: channelId, isActive: true },
      });

      if (!channel) {
        throw new NotFoundError('Channel not found');
      }

      // Check if already subscribed
      const existingSubscription = await this.prisma.subscription.findUnique({
        where: {
          userId_channelId: {
            userId,
            channelId,
          },
        },
      });

      if (existingSubscription) {
        throw new ValidationError('Already subscribed to this channel');
      }

      // Create subscription and increment subscriber count
      const [subscription] = await Promise.all([
        this.prisma.subscription.create({
          data: {
            userId,
            channelId,
          },
        }),
        this.prisma.podcastChannel.update({
          where: { id: channelId },
          data: {
            subscriberCount: { increment: 1 },
          },
        }),
      ]);

      logger.info('User subscribed to channel successfully', {
        userId,
        channelId,
        subscriptionId: subscription.id,
      });

      return { subscription };
    } catch (error) {
      logger.error('Failed to subscribe to channel', { error, channelId, userId });
      throw error;
    }
  }

  /**
   * Unsubscribe user from channel
   */
  async unsubscribeFromChannel(channelId: string, userId: string): Promise<void> {
    try {
      // Check if channel exists
      const channel = await this.prisma.podcastChannel.findUnique({
        where: { id: channelId, isActive: true },
      });

      if (!channel) {
        throw new NotFoundError('Channel not found');
      }

      // Check if subscribed
      const subscription = await this.prisma.subscription.findUnique({
        where: {
          userId_channelId: {
            userId,
            channelId,
          },
        },
      });

      if (!subscription) {
        throw new ValidationError('Not subscribed to this channel');
      }

      // Remove subscription and decrement subscriber count
      await Promise.all([
        this.prisma.subscription.delete({
          where: {
            userId_channelId: {
              userId,
              channelId,
            },
          },
        }),
        this.prisma.podcastChannel.update({
          where: { id: channelId },
          data: {
            subscriberCount: { decrement: 1 },
          },
        }),
      ]);

      logger.info('User unsubscribed from channel successfully', {
        userId,
        channelId,
      });
    } catch (error) {
      logger.error('Failed to unsubscribe from channel', { error, channelId, userId });
      throw error;
    }
  }

  /**
   * Get popular channels
   */
  async getPopularChannels(limit = 10): Promise<SafeChannel[]> {
    try {
      const channels = await this.prisma.podcastChannel.findMany({
        where: { isActive: true },
        orderBy: { subscriberCount: 'desc' },
        take: limit,
      });

      const sanitizedChannels = channels.map(channel => 
        ChannelModel.sanitizeChannelData(channel)
      );

      logger.info('Popular channels retrieved successfully', {
        count: channels.length,
        limit,
      });

      return sanitizedChannels;
    } catch (error) {
      logger.error('Failed to retrieve popular channels', { error });
      throw error;
    }
  }

  /**
   * Get channels by category
   */
  async getChannelsByCategory(category: string, limit = 10): Promise<SafeChannel[]> {
    try {
      const channels = await this.prisma.podcastChannel.findMany({
        where: {
          isActive: true,
          category,
        },
        orderBy: { subscriberCount: 'desc' },
        take: limit,
      });

      const sanitizedChannels = channels.map(channel => 
        ChannelModel.sanitizeChannelData(channel)
      );

      logger.info('Channels by category retrieved successfully', {
        category,
        count: channels.length,
        limit,
      });

      return sanitizedChannels;
    } catch (error) {
      logger.error('Failed to retrieve channels by category', { error, category });
      throw error;
    }
  }

  /**
   * Get user's subscribed channels
   */
  async getUserSubscriptions(userId: string, params: { page?: number; limit?: number } = {}): Promise<ChannelListResult> {
    const { page = 1, limit = 20 } = params;

    try {
      const skip = (page - 1) * limit;

      const [subscriptions, total] = await Promise.all([
        this.prisma.subscription.findMany({
          where: { userId },
          include: {
            channel: true,
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        this.prisma.subscription.count({ where: { userId } }),
      ]);

      const channels = subscriptions
        .map(sub => sub.channel)
        .filter(channel => channel.isActive)
        .map(channel => ChannelModel.sanitizeChannelData(channel));

      const pagination = calculatePagination(page, limit, total);

      logger.info('User subscriptions retrieved successfully', {
        userId,
        count: channels.length,
        total,
      });

      return {
        channels,
        pagination,
      };
    } catch (error) {
      logger.error('Failed to retrieve user subscriptions', { error, userId });
      throw error;
    }
  }

  /**
   * Get recently updated channels
   */
  async getRecentlyUpdatedChannels(limit = 10): Promise<SafeChannel[]> {
    try {
      const channels = await this.prisma.podcastChannel.findMany({
        where: { isActive: true },
        orderBy: { updatedAt: 'desc' },
        take: limit,
      });

      const sanitizedChannels = channels.map(channel => 
        ChannelModel.sanitizeChannelData(channel)
      );

      logger.info('Recently updated channels retrieved successfully', {
        count: channels.length,
        limit,
      });

      return sanitizedChannels;
    } catch (error) {
      logger.error('Failed to retrieve recently updated channels', { error });
      throw error;
    }
  }

  /**
   * Search channels with advanced filtering
   */
  async searchChannels(query: string, filters: {
    categories?: string[];
    minSubscribers?: number;
    maxSubscribers?: number;
    hasEpisodes?: boolean;
  } = {}): Promise<SafeChannel[]> {
    try {
      const where: any = {
        isActive: true,
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { authorName: { contains: query, mode: 'insensitive' } },
        ],
      };

      if (filters.categories && filters.categories.length > 0) {
        where.category = { in: filters.categories };
      }

      if (filters.minSubscribers !== undefined) {
        where.subscriberCount = { gte: filters.minSubscribers };
      }

      if (filters.maxSubscribers !== undefined) {
        where.subscriberCount = { 
          ...where.subscriberCount,
          lte: filters.maxSubscribers,
        };
      }

      if (filters.hasEpisodes) {
        where.episodeCount = { gt: 0 };
      }

      const channels = await this.prisma.podcastChannel.findMany({
        where,
        orderBy: [
          { subscriberCount: 'desc' },
          { updatedAt: 'desc' },
        ],
        take: 50, // Limit search results
      });

      const sanitizedChannels = channels.map(channel => 
        ChannelModel.sanitizeChannelData(channel)
      );

      logger.info('Channel search completed successfully', {
        query,
        filters,
        count: channels.length,
      });

      return sanitizedChannels;
    } catch (error) {
      logger.error('Failed to search channels', { error, query, filters });
      throw error;
    }
  }
}