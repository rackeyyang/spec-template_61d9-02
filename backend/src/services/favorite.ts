import { prisma } from '../config/database';
import {
  Favorite,
  FavoriteModel,
  FavoriteWithEpisode,
  FavoriteStats,
  FavoriteFilters,
  FavoriteSort,
  BulkFavoriteOperation,
  FavoriteExport,
  FavoriteRecommendation,
  FavoriteNotFoundError,
  EpisodeNotFoundError,
  DuplicateFavoriteError,
  FavoriteAccessDeniedError,
  FavoriteLimitExceededError,
  FAVORITE_CONSTANTS,
  validateFavoriteData,
  validateFavoriteFilters,
  validateFavoriteSort,
  validateBulkFavoriteOperation,
  calculateFavoriteStats,
  generateFavoriteRecommendations,
} from '../models/favorite';

export class FavoriteService {
  /**
   * Add episode to favorites
   */
  static async addToFavorites(data: Favorite): Promise<FavoriteModel> {
    const validatedData = validateFavoriteData(data);
    
    // Check if episode exists
    const episode = await prisma.episode.findUnique({
      where: { id: validatedData.episodeId },
    });
    
    if (!episode) {
      throw new EpisodeNotFoundError();
    }
    
    // Check if already favorited
    const existingFavorite = await prisma.favorite.findFirst({
      where: {
        userId: validatedData.userId,
        episodeId: validatedData.episodeId,
      },
    });
    
    if (existingFavorite) {
      throw new DuplicateFavoriteError();
    }
    
    // Check favorite limit
    const userFavoriteCount = await prisma.favorite.count({
      where: { userId: validatedData.userId },
    });
    
    if (userFavoriteCount >= FAVORITE_CONSTANTS.MAX_FAVORITES_PER_USER) {
      throw new FavoriteLimitExceededError();
    }
    
    // Create favorite
    const favorite = await prisma.favorite.create({
      data: validatedData,
    });
    
    return favorite;
  }
  
  /**
   * Get user favorites with pagination and filtering
   */
  static async getUserFavorites(
    userId: string,
    page: number = 1,
    limit: number = FAVORITE_CONSTANTS.DEFAULT_PAGE_SIZE,
    filters?: FavoriteFilters,
    sort?: FavoriteSort
  ): Promise<{
    favorites: FavoriteWithEpisode[];
    total: number;
    hasMore: boolean;
  }> {
    const validatedLimit = Math.min(limit, FAVORITE_CONSTANTS.MAX_PAGE_SIZE);
    const skip = (page - 1) * validatedLimit;
    
    // Build where clause
    const where: any = { userId };
    
    if (filters) {
      const validatedFilters = validateFavoriteFilters(filters);
      
      if (validatedFilters.category) {
        where.episode = {
          channel: {
            category: validatedFilters.category,
          },
        };
      }
      
      if (validatedFilters.channelId) {
        where.episode = {
          ...where.episode,
          channelId: validatedFilters.channelId,
        };
      }
      
      if (validatedFilters.duration) {
        const durationFilter: any = {};
        if (validatedFilters.duration.min !== undefined) {
          durationFilter.gte = validatedFilters.duration.min;
        }
        if (validatedFilters.duration.max !== undefined) {
          durationFilter.lte = validatedFilters.duration.max;
        }
        
        where.episode = {
          ...where.episode,
          duration: durationFilter,
        };
      }
      
      if (validatedFilters.favoritedAfter) {
        where.favoritedAt = {
          gte: validatedFilters.favoritedAfter,
        };
      }
      
      if (validatedFilters.favoritedBefore) {
        where.favoritedAt = {
          ...where.favoritedAt,
          lte: validatedFilters.favoritedBefore,
        };
      }
      
      if (validatedFilters.search) {
        where.episode = {
          ...where.episode,
          OR: [
            { title: { contains: validatedFilters.search, mode: 'insensitive' } },
            { description: { contains: validatedFilters.search, mode: 'insensitive' } },
            { channel: { title: { contains: validatedFilters.search, mode: 'insensitive' } } },
          ],
        };
      }
    }
    
    // Build order by clause
    let orderBy: any = { favoritedAt: 'desc' };
    
    if (sort) {
      const validatedSort = validateFavoriteSort(sort);
      
      if (validatedSort.field === 'title' || validatedSort.field === 'duration' || validatedSort.field === 'publishedAt') {
        orderBy = {
          episode: {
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
    const [favorites, total] = await Promise.all([
      prisma.favorite.findMany({
        where,
        include: {
          episode: {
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
          },
        },
        orderBy,
        skip,
        take: validatedLimit,
      }),
      prisma.favorite.count({ where }),
    ]);
    
    const hasMore = skip + validatedLimit < total;
    
    return {
      favorites: favorites as FavoriteWithEpisode[],
      total,
      hasMore,
    };
  }
  
  /**
   * Remove from favorites
   */
  static async removeFromFavorites(favoriteId: string, userId: string): Promise<void> {
    // Check if favorite exists and belongs to user
    const existingFavorite = await prisma.favorite.findUnique({
      where: { id: favoriteId },
    });
    
    if (!existingFavorite) {
      throw new FavoriteNotFoundError();
    }
    
    if (existingFavorite.userId !== userId) {
      throw new FavoriteAccessDeniedError();
    }
    
    // Delete favorite
    await prisma.favorite.delete({
      where: { id: favoriteId },
    });
  }
  
  /**
   * Remove from favorites by episode ID
   */
  static async removeFromFavoritesByEpisode(episodeId: string, userId: string): Promise<void> {
    const existingFavorite = await prisma.favorite.findFirst({
      where: {
        userId,
        episodeId,
      },
    });
    
    if (!existingFavorite) {
      throw new FavoriteNotFoundError();
    }
    
    await prisma.favorite.delete({
      where: { id: existingFavorite.id },
    });
  }
  
  /**
   * Check if episode is favorited by user
   */
  static async isEpisodeFavorited(userId: string, episodeId: string): Promise<boolean> {
    const favorite = await prisma.favorite.findFirst({
      where: {
        userId,
        episodeId,
      },
    });
    
    return favorite !== null;
  }
  
  /**
   * Get favorite by user and episode
   */
  static async getFavoriteByUserAndEpisode(
    userId: string,
    episodeId: string
  ): Promise<FavoriteModel | null> {
    const favorite = await prisma.favorite.findFirst({
      where: {
        userId,
        episodeId,
      },
    });
    
    return favorite;
  }
  
  /**
   * Get favorite statistics for user
   */
  static async getUserFavoriteStats(userId: string): Promise<FavoriteStats> {
    const { favorites } = await this.getUserFavorites(userId, 1, 10000);
    return calculateFavoriteStats(favorites);
  }
  
  /**
   * Bulk add to favorites
   */
  static async bulkAddToFavorites(
    userId: string,
    operation: BulkFavoriteOperation
  ): Promise<{
    successful: string[];
    failed: Array<{ episodeId: string; error: string }>;
  }> {
    const validatedOperation = validateBulkFavoriteOperation(operation);
    
    const successful: string[] = [];
    const failed: Array<{ episodeId: string; error: string }> = [];
    
    for (const episodeId of validatedOperation.episodeIds) {
      try {
        await this.addToFavorites({
          userId,
          episodeId,
        });
        successful.push(episodeId);
      } catch (error: any) {
        failed.push({
          episodeId,
          error: error.message,
        });
      }
    }
    
    return { successful, failed };
  }
  
  /**
   * Bulk remove from favorites
   */
  static async bulkRemoveFromFavorites(
    userId: string,
    episodeIds: string[]
  ): Promise<{
    successful: string[];
    failed: Array<{ episodeId: string; error: string }>;
  }> {
    const successful: string[] = [];
    const failed: Array<{ episodeId: string; error: string }> = [];
    
    for (const episodeId of episodeIds) {
      try {
        await this.removeFromFavoritesByEpisode(episodeId, userId);
        successful.push(episodeId);
      } catch (error: any) {
        failed.push({
          episodeId,
          error: error.message,
        });
      }
    }
    
    return { successful, failed };
  }
  
  /**
   * Export user favorites
   */
  static async exportUserFavorites(userId: string): Promise<FavoriteExport> {
    const { favorites } = await this.getUserFavorites(userId, 1, 10000);
    
    const exportData: FavoriteExport = {
      favorites: favorites.map(fav => ({
        episodeTitle: fav.episode.title,
        episodeDescription: fav.episode.description,
        channelTitle: fav.episode.channel.title,
        category: fav.episode.channel.category,
        duration: fav.episode.duration,
        favoritedAt: fav.favoritedAt.toISOString(),
        audioUrl: fav.episode.audioUrl,
      })),
      exportedAt: new Date().toISOString(),
      totalCount: favorites.length,
    };
    
    return exportData;
  }
  
  /**
   * Get recommended episodes based on user favorites
   */
  static async getRecommendedEpisodes(
    userId: string,
    limit: number = FAVORITE_CONSTANTS.RECOMMENDATION_LIMIT
  ): Promise<FavoriteRecommendation[]> {
    // Get user favorites
    const { favorites } = await this.getUserFavorites(userId, 1, 1000);
    
    if (favorites.length === 0) {
      return [];
    }
    
    // Get all episodes for recommendation algorithm
    const allEpisodes = await prisma.episode.findMany({
      include: {
        channel: {
          select: {
            id: true,
            title: true,
            category: true,
          },
        },
      },
      orderBy: { publishedAt: 'desc' },
      take: 1000, // Limit for performance
    });
    
    return generateFavoriteRecommendations(favorites, allEpisodes);
  }
  
  /**
   * Get recently favorited episodes
   */
  static async getRecentlyFavorited(
    userId: string,
    limit: number = 10
  ): Promise<FavoriteWithEpisode[]> {
    const favorites = await prisma.favorite.findMany({
      where: { userId },
      include: {
        episode: {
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
        },
      },
      orderBy: { favoritedAt: 'desc' },
      take: limit,
    });
    
    return favorites as FavoriteWithEpisode[];
  }
  
  /**
   * Get favorite episodes by category
   */
  static async getFavoritesByCategory(
    userId: string,
    category: string,
    limit: number = 20
  ): Promise<FavoriteWithEpisode[]> {
    const favorites = await prisma.favorite.findMany({
      where: {
        userId,
        episode: {
          channel: {
            category,
          },
        },
      },
      include: {
        episode: {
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
        },
      },
      orderBy: { favoritedAt: 'desc' },
      take: limit,
    });
    
    return favorites as FavoriteWithEpisode[];
  }
  
  /**
   * Get favorite episodes by channel
   */
  static async getFavoritesByChannel(
    userId: string,
    channelId: string,
    limit: number = 20
  ): Promise<FavoriteWithEpisode[]> {
    const favorites = await prisma.favorite.findMany({
      where: {
        userId,
        episode: {
          channelId,
        },
      },
      include: {
        episode: {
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
        },
      },
      orderBy: { favoritedAt: 'desc' },
      take: limit,
    });
    
    return favorites as FavoriteWithEpisode[];
  }
  
  /**
   * Search favorites
   */
  static async searchFavorites(
    userId: string,
    query: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{
    favorites: FavoriteWithEpisode[];
    total: number;
    hasMore: boolean;
  }> {
    return this.getUserFavorites(
      userId,
      page,
      limit,
      { search: query }
    );
  }
  
  /**
   * Get favorites summary for dashboard
   */
  static async getFavoritesSummary(userId: string): Promise<{
    totalFavorites: number;
    recentFavorites: FavoriteWithEpisode[];
    topCategories: Array<{ category: string; count: number }>;
    recommendations: FavoriteRecommendation[];
  }> {
    const [stats, recentFavorites, recommendations] = await Promise.all([
      this.getUserFavoriteStats(userId),
      this.getRecentlyFavorited(userId, 5),
      this.getRecommendedEpisodes(userId, 5),
    ]);
    
    return {
      totalFavorites: stats.totalFavorites,
      recentFavorites,
      topCategories: stats.topCategories,
      recommendations,
    };
  }
}