import { PrismaClient } from '@prisma/client';
import { 
  calculateAverageProgress, 
  getTotalListenTime, 
  getCompletedEpisodesCount, 
  getFavoriteCategory,
  getListenStreak 
} from '../models/listen-history';

export interface UserProfile {
  user: {
    id: string;
    email: string;
    username: string;
    avatarUrl?: string | null;
    emailVerified: boolean;
    createdAt: Date;
    updatedAt: Date;
  };
  statistics: {
    subscriptionsCount: number;
    favoritesCount: number;
    listenHistoryCount: number;
    totalListenTime: number;
  };
}

export interface UserProfileUpdate {
  username?: string;
  avatarUrl?: string;
  email?: string;
}

export interface UserSubscription {
  id: string;
  subscribedAt: Date;
  notificationEnabled: boolean;
  channel: {
    id: string;
    name: string;
    description: string;
    imageUrl: string;
    category: string;
    subscriberCount: number;
    createdAt: Date;
    updatedAt: Date;
  };
}

export interface UserFavorite {
  id: string;
  favoritedAt: Date;
  notes?: string | null;
  episode: {
    id: string;
    title: string;
    description: string;
    audioUrl: string;
    duration: number;
    publishedAt: Date;
    channel: {
      id: string;
      name: string;
      imageUrl: string;
    };
  };
}

export interface ListenHistoryStats {
  totalEpisodes: number;
  completedEpisodes: number;
  totalListenTime: number;
  averageProgress: number;
  streakDays: number;
  favoriteCategory: string;
}

export class ProfileService {
  constructor(private prisma: PrismaClient) {}

  async getUserProfile(userId: string): Promise<UserProfile> {
    // Get user data
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        avatarUrl: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Get statistics in parallel
    const [subscriptionsCount, favoritesCount, listenHistoryCount, totalListenTimeResult] = await Promise.all([
      this.prisma.subscription.count({
        where: { userId },
      }),
      this.prisma.favorite.count({
        where: { userId },
      }),
      this.prisma.listenHistory.count({
        where: { userId },
      }),
      this.prisma.listenHistory.aggregate({
        where: { userId },
        _sum: {
          progressSeconds: true,
        },
      }),
    ]);

    const totalListenTime = totalListenTimeResult._sum.progressSeconds || 0;

    return {
      user,
      statistics: {
        subscriptionsCount,
        favoritesCount,
        listenHistoryCount,
        totalListenTime,
      },
    };
  }

  async updateUserProfile(userId: string, updateData: UserProfileUpdate): Promise<UserProfile['user']> {
    // Validate update data
    if (updateData.username !== undefined) {
      if (typeof updateData.username !== 'string' || updateData.username.trim().length < 3 || updateData.username.trim().length > 30) {
        throw new Error('Username must be between 3 and 30 characters');
      }

      // Check username uniqueness
      const existingUser = await this.prisma.user.findUnique({
        where: { username: updateData.username.trim() },
      });

      if (existingUser && existingUser.id !== userId) {
        throw new Error('Username already exists');
      }
    }

    if (updateData.avatarUrl !== undefined) {
      if (updateData.avatarUrl && !this.isValidUrl(updateData.avatarUrl)) {
        throw new Error('Invalid avatar URL');
      }
    }

    if (updateData.email !== undefined) {
      if (!this.isValidEmail(updateData.email)) {
        throw new Error('Invalid email format');
      }

      // Check email uniqueness
      const existingUser = await this.prisma.user.findUnique({
        where: { email: updateData.email },
      });

      if (existingUser && existingUser.id !== userId) {
        throw new Error('Email already exists');
      }
    }

    // Prepare clean update data
    const cleanUpdateData: any = {};
    if (updateData.username !== undefined) {
      cleanUpdateData.username = updateData.username.trim();
    }
    if (updateData.avatarUrl !== undefined) {
      cleanUpdateData.avatarUrl = updateData.avatarUrl;
    }
    if (updateData.email !== undefined) {
      cleanUpdateData.email = updateData.email;
    }

    // Update user
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: cleanUpdateData,
      select: {
        id: true,
        email: true,
        username: true,
        avatarUrl: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return updatedUser;
  }

  async getUserSubscriptions(
    userId: string, 
    page: number = 1, 
    limit: number = 10
  ): Promise<{
    subscriptions: UserSubscription[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const skip = (page - 1) * limit;

    const [subscriptions, total] = await Promise.all([
      this.prisma.subscription.findMany({
        where: { userId },
        include: {
          channel: {
            select: {
              id: true,
              name: true,
              description: true,
              imageUrl: true,
              category: true,
              subscriberCount: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
        orderBy: { subscribedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.subscription.count({
        where: { userId },
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      subscriptions,
      total,
      page,
      totalPages,
    };
  }

  async getUserFavorites(
    userId: string, 
    page: number = 1, 
    limit: number = 10
  ): Promise<{
    favorites: UserFavorite[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const skip = (page - 1) * limit;

    const [favorites, total] = await Promise.all([
      this.prisma.favorite.findMany({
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
        orderBy: { favoritedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.favorite.count({
        where: { userId },
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      favorites,
      total,
      page,
      totalPages,
    };
  }

  async deleteUserAccount(userId: string): Promise<void> {
    // Prisma will handle cascade deletion of related records
    // due to the foreign key constraints and onDelete: Cascade
    await this.prisma.user.delete({
      where: { id: userId },
    });
  }

  async getListenHistoryStats(userId: string): Promise<ListenHistoryStats> {
    // Get listen history with episode and channel data
    const historyData = await this.prisma.listenHistory.findMany({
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
    });

    const totalEpisodes = historyData.length;
    
    if (totalEpisodes === 0) {
      return {
        totalEpisodes: 0,
        completedEpisodes: 0,
        totalListenTime: 0,
        averageProgress: 0,
        streakDays: 0,
        favoriteCategory: 'Unknown',
      };
    }

    // Calculate statistics
    const completedEpisodes = getCompletedEpisodesCount(historyData);
    const totalListenTime = getTotalListenTime(historyData);
    const averageProgress = calculateAverageProgress(historyData);
    const favoriteCategory = getFavoriteCategory(historyData);

    // Calculate streak days
    const historyForStreak = await this.prisma.listenHistory.findMany({
      where: { userId },
      select: { lastListenedAt: true },
      orderBy: { lastListenedAt: 'desc' },
    });

    const streakDays = getListenStreak(historyForStreak);

    return {
      totalEpisodes,
      completedEpisodes,
      totalListenTime,
      averageProgress,
      streakDays,
      favoriteCategory,
    };
  }

  async getUserActivity(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{
    activities: any[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const skip = (page - 1) * limit;

    // Get recent activities from different sources
    const [subscriptions, favorites, listenHistory] = await Promise.all([
      this.prisma.subscription.findMany({
        where: { userId },
        include: {
          channel: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
            },
          },
        },
        orderBy: { subscribedAt: 'desc' },
        take: limit,
      }),
      this.prisma.favorite.findMany({
        where: { userId },
        include: {
          episode: {
            select: {
              id: true,
              title: true,
              channel: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
        orderBy: { favoritedAt: 'desc' },
        take: limit,
      }),
      this.prisma.listenHistory.findMany({
        where: { userId },
        include: {
          episode: {
            select: {
              id: true,
              title: true,
              duration: true,
              channel: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
        orderBy: { lastListenedAt: 'desc' },
        take: limit,
      }),
    ]);

    // Combine and format activities
    const activities: any[] = [];

    subscriptions.forEach(sub => {
      activities.push({
        id: `sub-${sub.id}`,
        type: 'subscription',
        title: '订阅了频道',
        description: sub.channel.name,
        timestamp: sub.subscribedAt,
        metadata: {
          channelId: sub.channel.id,
          channelName: sub.channel.name,
          channelImage: sub.channel.imageUrl,
        },
      });
    });

    favorites.forEach(fav => {
      activities.push({
        id: `fav-${fav.id}`,
        type: 'favorite',
        title: '收藏了节目',
        description: fav.episode.title,
        timestamp: fav.favoritedAt,
        metadata: {
          episodeId: fav.episode.id,
          episodeTitle: fav.episode.title,
          channelName: fav.episode.channel.name,
        },
      });
    });

    listenHistory.forEach(history => {
      const isCompleted = history.progressSeconds >= history.episode.duration * 0.95;
      activities.push({
        id: `listen-${history.id}`,
        type: isCompleted ? 'complete' : 'listen',
        title: isCompleted ? '完成了节目' : '收听了节目',
        description: history.episode.title,
        timestamp: history.lastListenedAt,
        metadata: {
          episodeId: history.episode.id,
          episodeTitle: history.episode.title,
          channelName: history.episode.channel.name,
          progress: Math.round((history.progressSeconds / history.episode.duration) * 100),
          duration: history.episode.duration,
        },
      });
    });

    // Sort by timestamp and paginate
    activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    const paginatedActivities = activities.slice(skip, skip + limit);
    const total = activities.length;
    const totalPages = Math.ceil(total / limit);

    return {
      activities: paginatedActivities,
      total,
      page,
      totalPages,
    };
  }

  async updateUserPreferences(
    userId: string,
    preferences: {
      notificationsEnabled?: boolean;
      autoPlay?: boolean;
      playbackSpeed?: number;
      theme?: 'light' | 'dark' | 'auto';
      language?: string;
    }
  ): Promise<void> {
    // For now, we'll store preferences as JSON in the user table
    // In a real application, you might want a separate preferences table
    const currentUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { preferences: true },
    });

    const currentPreferences = currentUser?.preferences as any || {};
    const updatedPreferences = { ...currentPreferences, ...preferences };

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        preferences: updatedPreferences,
      },
    });
  }

  async getUserPreferences(userId: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { preferences: true },
    });

    return user?.preferences || {
      notificationsEnabled: true,
      autoPlay: false,
      playbackSpeed: 1.0,
      theme: 'auto',
      language: 'zh-CN',
    };
  }

  // Private helper methods
  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Statistics helper methods
  async getWeeklyStats(userId: string): Promise<{
    weeklyListenTime: number;
    weeklyEpisodes: number;
    weeklyProgress: number;
  }> {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const weeklyHistory = await this.prisma.listenHistory.findMany({
      where: {
        userId,
        lastListenedAt: {
          gte: oneWeekAgo,
        },
      },
      include: {
        episode: {
          select: {
            duration: true,
          },
        },
      },
    });

    const weeklyListenTime = getTotalListenTime(weeklyHistory);
    const weeklyEpisodes = weeklyHistory.length;
    const weeklyProgress = calculateAverageProgress(weeklyHistory);

    return {
      weeklyListenTime,
      weeklyEpisodes,
      weeklyProgress,
    };
  }

  async getMonthlyStats(userId: string): Promise<{
    monthlyListenTime: number;
    monthlyEpisodes: number;
    monthlyProgress: number;
  }> {
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    const monthlyHistory = await this.prisma.listenHistory.findMany({
      where: {
        userId,
        lastListenedAt: {
          gte: oneMonthAgo,
        },
      },
      include: {
        episode: {
          select: {
            duration: true,
          },
        },
      },
    });

    const monthlyListenTime = getTotalListenTime(monthlyHistory);
    const monthlyEpisodes = monthlyHistory.length;
    const monthlyProgress = calculateAverageProgress(monthlyHistory);

    return {
      monthlyListenTime,
      monthlyEpisodes,
      monthlyProgress,
    };
  }
}