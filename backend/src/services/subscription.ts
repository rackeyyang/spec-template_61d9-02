import { prisma } from '../config/database';
import {
  Subscription,
  UpdateSubscription,
  SubscriptionModel,
  SubscriptionWithChannel,
  SubscriptionStats,
  SubscriptionFilters,
  SubscriptionSort,
  BulkSubscriptionOperation,
  SubscriptionExport,
  SubscriptionNotFoundError,
  ChannelNotFoundError,
  ChannelInactiveError,
  DuplicateSubscriptionError,
  SubscriptionAccessDeniedError,
  SUBSCRIPTION_CONSTANTS,
  validateSubscriptionData,
  validateUpdateSubscriptionData,
  validateSubscriptionFilters,
  validateSubscriptionSort,
  validateBulkSubscriptionOperation,
} from '../models/subscription';

export class SubscriptionService {
  /**
   * Create a new subscription
   */
  static async createSubscription(data: Subscription): Promise<SubscriptionModel> {
    const validatedData = validateSubscriptionData(data);
    
    // Check if channel exists and is active
    const channel = await prisma.podcastChannel.findUnique({
      where: { id: validatedData.channelId },
    });
    
    if (!channel) {
      throw new ChannelNotFoundError();
    }
    
    if (!channel.isActive) {
      throw new ChannelInactiveError();
    }
    
    // Check if subscription already exists
    const existingSubscription = await prisma.subscription.findFirst({
      where: {
        userId: validatedData.userId,
        channelId: validatedData.channelId,
      },
    });
    
    if (existingSubscription) {
      throw new DuplicateSubscriptionError();
    }
    
    // Check subscription limit
    const userSubscriptionCount = await prisma.subscription.count({
      where: { userId: validatedData.userId },
    });
    
    if (userSubscriptionCount >= SUBSCRIPTION_CONSTANTS.MAX_SUBSCRIPTIONS_PER_USER) {
      throw new Error('Maximum subscriptions limit reached');
    }
    
    // Create subscription
    const subscription = await prisma.subscription.create({
      data: validatedData,
    });
    
    return subscription;
  }
  
  /**
   * Get user subscriptions with pagination
   */
  static async getUserSubscriptions(
    userId: string,
    page: number = 1,
    limit: number = SUBSCRIPTION_CONSTANTS.DEFAULT_PAGE_SIZE,
    filters?: SubscriptionFilters,
    sort?: SubscriptionSort
  ): Promise<{
    subscriptions: SubscriptionWithChannel[];
    total: number;
    hasMore: boolean;
  }> {
    const validatedLimit = Math.min(limit, SUBSCRIPTION_CONSTANTS.MAX_PAGE_SIZE);
    const skip = (page - 1) * validatedLimit;
    
    // Build where clause
    const where: any = { userId };
    
    if (filters) {
      const validatedFilters = validateSubscriptionFilters(filters);
      
      if (validatedFilters.category) {
        where.channel = {
          category: validatedFilters.category,
        };
      }
      
      if (validatedFilters.language) {
        where.channel = {
          ...where.channel,
          language: validatedFilters.language,
        };
      }
      
      if (validatedFilters.isActive !== undefined) {
        where.channel = {
          ...where.channel,
          isActive: validatedFilters.isActive,
        };
      }
      
      if (validatedFilters.notifications !== undefined) {
        where.notifications = validatedFilters.notifications;
      }
      
      if (validatedFilters.subscribedAfter) {
        where.subscribedAt = {
          gte: validatedFilters.subscribedAfter,
        };
      }
      
      if (validatedFilters.subscribedBefore) {
        where.subscribedAt = {
          ...where.subscribedAt,
          lte: validatedFilters.subscribedBefore,
        };
      }
    }
    
    // Build order by clause
    let orderBy: any = { subscribedAt: 'desc' };
    
    if (sort) {
      const validatedSort = validateSubscriptionSort(sort);
      
      if (validatedSort.field === 'title' || validatedSort.field === 'category') {
        orderBy = {
          channel: {
            [validatedSort.field]: validatedSort.order,
          },
        };
      } else {
        orderBy = {
          [validatedSort.field]: validatedSort.order,
        };
      }
    }
    
    // Execute queries
    const [subscriptions, total] = await Promise.all([
      prisma.subscription.findMany({
        where,
        include: {
          channel: {
            select: {
              id: true,
              title: true,
              description: true,
              imageUrl: true,
              category: true,
              language: true,
              isActive: true,
            },
          },
        },
        orderBy,
        skip,
        take: validatedLimit,
      }),
      prisma.subscription.count({ where }),
    ]);
    
    const hasMore = skip + validatedLimit < total;
    
    return {
      subscriptions: subscriptions as SubscriptionWithChannel[],
      total,
      hasMore,
    };
  }
  
  /**
   * Update subscription
   */
  static async updateSubscription(
    subscriptionId: string,
    userId: string,
    data: UpdateSubscription
  ): Promise<SubscriptionModel> {
    const validatedData = validateUpdateSubscriptionData(data);
    
    // Check if subscription exists and belongs to user
    const existingSubscription = await prisma.subscription.findUnique({
      where: { id: subscriptionId },
    });
    
    if (!existingSubscription) {
      throw new SubscriptionNotFoundError();
    }
    
    if (existingSubscription.userId !== userId) {
      throw new SubscriptionAccessDeniedError();
    }
    
    // Update subscription
    const subscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: validatedData,
    });
    
    return subscription;
  }
  
  /**
   * Delete subscription
   */
  static async deleteSubscription(subscriptionId: string, userId: string): Promise<void> {
    // Check if subscription exists and belongs to user
    const existingSubscription = await prisma.subscription.findUnique({
      where: { id: subscriptionId },
    });
    
    if (!existingSubscription) {
      throw new SubscriptionNotFoundError();
    }
    
    if (existingSubscription.userId !== userId) {
      throw new SubscriptionAccessDeniedError();
    }
    
    // Delete subscription
    await prisma.subscription.delete({
      where: { id: subscriptionId },
    });
  }
  
  /**
   * Get subscription by user and channel
   */
  static async getSubscriptionByUserAndChannel(
    userId: string,
    channelId: string
  ): Promise<SubscriptionModel | null> {
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId,
        channelId,
      },
    });
    
    return subscription;
  }
  
  /**
   * Check if user is subscribed to channel
   */
  static async isUserSubscribed(userId: string, channelId: string): Promise<boolean> {
    const subscription = await this.getSubscriptionByUserAndChannel(userId, channelId);
    return subscription !== null;
  }
  
  /**
   * Get subscription statistics for user
   */
  static async getUserSubscriptionStats(userId: string): Promise<SubscriptionStats> {
    const [
      totalSubscriptions,
      activeSubscriptions,
      subscriptionsThisMonth,
      categoryStats,
    ] = await Promise.all([
      // Total subscriptions
      prisma.subscription.count({
        where: { userId },
      }),
      
      // Active subscriptions (active channels)
      prisma.subscription.count({
        where: {
          userId,
          channel: { isActive: true },
        },
      }),
      
      // Subscriptions this month
      prisma.subscription.count({
        where: {
          userId,
          subscribedAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
      
      // Category statistics
      prisma.subscription.groupBy({
        by: ['channelId'],
        where: { userId },
        _count: { channelId: true },
      }),
    ]);
    
    // Get category counts
    const channelIds = categoryStats.map(stat => stat.channelId);
    const channels = await prisma.podcastChannel.findMany({
      where: { id: { in: channelIds } },
      select: { id: true, category: true },
    });
    
    const categoryMap = new Map<string, number>();
    channels.forEach(channel => {
      const count = categoryStats.find(stat => stat.channelId === channel.id)?._count.channelId || 0;
      const currentCount = categoryMap.get(channel.category) || 0;
      categoryMap.set(channel.category, currentCount + count);
    });
    
    const topCategories = Array.from(categoryMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    
    return {
      totalSubscriptions,
      activeSubscriptions,
      subscriptionsThisMonth,
      topCategories,
    };
  }
  
  /**
   * Bulk subscribe to channels
   */
  static async bulkSubscribe(
    userId: string,
    operation: BulkSubscriptionOperation
  ): Promise<{
    successful: string[];
    failed: Array<{ channelId: string; error: string }>;
  }> {
    const validatedOperation = validateBulkSubscriptionOperation(operation);
    
    const successful: string[] = [];
    const failed: Array<{ channelId: string; error: string }> = [];
    
    for (const channelId of validatedOperation.channelIds) {
      try {
        await this.createSubscription({
          userId,
          channelId,
          notifications: validatedOperation.notifications || true,
        });
        successful.push(channelId);
      } catch (error: any) {
        failed.push({
          channelId,
          error: error.message,
        });
      }
    }
    
    return { successful, failed };
  }
  
  /**
   * Bulk unsubscribe from channels
   */
  static async bulkUnsubscribe(
    userId: string,
    channelIds: string[]
  ): Promise<{
    successful: string[];
    failed: Array<{ channelId: string; error: string }>;
  }> {
    const successful: string[] = [];
    const failed: Array<{ channelId: string; error: string }> = [];
    
    for (const channelId of channelIds) {
      try {
        const subscription = await this.getSubscriptionByUserAndChannel(userId, channelId);
        if (subscription) {
          await this.deleteSubscription(subscription.id, userId);
          successful.push(channelId);
        } else {
          failed.push({
            channelId,
            error: 'Subscription not found',
          });
        }
      } catch (error: any) {
        failed.push({
          channelId,
          error: error.message,
        });
      }
    }
    
    return { successful, failed };
  }
  
  /**
   * Export user subscriptions
   */
  static async exportUserSubscriptions(userId: string): Promise<SubscriptionExport> {
    const { subscriptions } = await this.getUserSubscriptions(userId, 1, 10000);
    
    const exportData: SubscriptionExport = {
      subscriptions: subscriptions.map(sub => ({
        channelTitle: sub.channel.title,
        channelDescription: sub.channel.description,
        category: sub.channel.category,
        subscribedAt: sub.subscribedAt.toISOString(),
        notifications: sub.notifications,
      })),
      exportedAt: new Date().toISOString(),
      totalCount: subscriptions.length,
    };
    
    return exportData;
  }
  
  /**
   * Get recommended channels based on user subscriptions
   */
  static async getRecommendedChannels(
    userId: string,
    limit: number = 10
  ): Promise<any[]> {
    // Get user's subscription categories
    const userSubscriptions = await prisma.subscription.findMany({
      where: { userId },
      include: { channel: true },
    });
    
    const subscribedCategories = new Set(
      userSubscriptions.map(sub => sub.channel.category)
    );
    const subscribedChannelIds = new Set(
      userSubscriptions.map(sub => sub.channelId)
    );
    
    if (subscribedCategories.size === 0) {
      // If no subscriptions, return popular channels
      return prisma.podcastChannel.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        take: limit,
      });
    }
    
    // Find channels in similar categories that user hasn't subscribed to
    const recommendedChannels = await prisma.podcastChannel.findMany({
      where: {
        isActive: true,
        category: { in: Array.from(subscribedCategories) },
        id: { notIn: Array.from(subscribedChannelIds) },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    
    return recommendedChannels;
  }
  
  /**
   * Get subscription activity feed
   */
  static async getSubscriptionActivityFeed(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{
    activities: any[];
    total: number;
    hasMore: boolean;
  }> {
    const skip = (page - 1) * limit;
    
    // Get user's subscribed channels
    const subscriptions = await prisma.subscription.findMany({
      where: { userId },
      select: { channelId: true },
    });
    
    const channelIds = subscriptions.map(sub => sub.channelId);
    
    if (channelIds.length === 0) {
      return { activities: [], total: 0, hasMore: false };
    }
    
    // Get recent episodes from subscribed channels
    const [episodes, total] = await Promise.all([
      prisma.episode.findMany({
        where: { channelId: { in: channelIds } },
        include: {
          channel: {
            select: {
              id: true,
              title: true,
              imageUrl: true,
              category: true,
            },
          },
        },
        orderBy: { publishedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.episode.count({
        where: { channelId: { in: channelIds } },
      }),
    ]);
    
    const activities = episodes.map(episode => ({
      type: 'new_episode',
      episodeId: episode.id,
      episodeTitle: episode.title,
      channelId: episode.channelId,
      channelTitle: episode.channel.title,
      channelImage: episode.channel.imageUrl,
      publishedAt: episode.publishedAt,
      duration: episode.duration,
    }));
    
    const hasMore = skip + limit < total;
    
    return { activities, total, hasMore };
  }
}