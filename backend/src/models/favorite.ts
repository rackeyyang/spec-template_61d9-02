import { z } from 'zod';

// Favorite data validation schema
export const FavoriteSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  episodeId: z.string().min(1, 'Episode ID is required'),
});

// TypeScript types
export type Favorite = z.infer<typeof FavoriteSchema>;

// Validation functions
export const validateFavoriteData = (data: any): Favorite => {
  return FavoriteSchema.parse(data);
};

// Favorite model interface for database operations
export interface FavoriteModel {
  id: string;
  userId: string;
  episodeId: string;
  favoritedAt: Date;
}

// Favorite with episode details for API responses
export interface FavoriteWithEpisode extends FavoriteModel {
  episode: {
    id: string;
    title: string;
    description: string;
    audioUrl: string;
    duration: number;
    publishedAt: Date;
    channelId: string;
    channel: {
      id: string;
      title: string;
      imageUrl: string;
      category: string;
    };
  };
}

// Favorite statistics
export interface FavoriteStats {
  totalFavorites: number;
  favoritesThisMonth: number;
  averageDuration: number;
  topCategories: Array<{
    category: string;
    count: number;
  }>;
  topChannels: Array<{
    channelId: string;
    channelTitle: string;
    count: number;
  }>;
}

// Utility functions
export const formatFavoriteForAPI = (favorite: FavoriteModel): any => {
  return {
    id: favorite.id,
    userId: favorite.userId,
    episodeId: favorite.episodeId,
    favoritedAt: favorite.favoritedAt.toISOString(),
  };
};

export const formatFavoriteWithEpisodeForAPI = (favorite: FavoriteWithEpisode): any => {
  return {
    id: favorite.id,
    userId: favorite.userId,
    episodeId: favorite.episodeId,
    favoritedAt: favorite.favoritedAt.toISOString(),
    episode: {
      id: favorite.episode.id,
      title: favorite.episode.title,
      description: favorite.episode.description,
      audioUrl: favorite.episode.audioUrl,
      duration: favorite.episode.duration,
      publishedAt: favorite.episode.publishedAt.toISOString(),
      channelId: favorite.episode.channelId,
      channel: {
        id: favorite.episode.channel.id,
        title: favorite.episode.channel.title,
        imageUrl: favorite.episode.channel.imageUrl,
        category: favorite.episode.channel.category,
      },
    },
  };
};

// Favorite filter options
export interface FavoriteFilters {
  category?: string;
  channelId?: string;
  duration?: {
    min?: number;
    max?: number;
  };
  favoritedAfter?: Date;
  favoritedBefore?: Date;
  search?: string;
}

export const FavoriteFiltersSchema = z.object({
  category: z.string().optional(),
  channelId: z.string().optional(),
  duration: z.object({
    min: z.number().min(0).optional(),
    max: z.number().min(0).optional(),
  }).optional(),
  favoritedAfter: z.date().optional(),
  favoritedBefore: z.date().optional(),
  search: z.string().optional(),
});

export const validateFavoriteFilters = (data: any): FavoriteFilters => {
  // Convert string dates to Date objects if present
  if (data.favoritedAfter && typeof data.favoritedAfter === 'string') {
    data.favoritedAfter = new Date(data.favoritedAfter);
  }
  if (data.favoritedBefore && typeof data.favoritedBefore === 'string') {
    data.favoritedBefore = new Date(data.favoritedBefore);
  }
  
  return FavoriteFiltersSchema.parse(data);
};

// Favorite sort options
export type FavoriteSortField = 'favoritedAt' | 'title' | 'duration' | 'publishedAt';
export type SortOrder = 'asc' | 'desc';

export interface FavoriteSort {
  field: FavoriteSortField;
  order: SortOrder;
}

export const FavoriteSortSchema = z.object({
  field: z.enum(['favoritedAt', 'title', 'duration', 'publishedAt']).default('favoritedAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const validateFavoriteSort = (data: any): FavoriteSort => {
  return FavoriteSortSchema.parse(data);
};

// Bulk favorite operations
export interface BulkFavoriteOperation {
  episodeIds: string[];
}

export const BulkFavoriteOperationSchema = z.object({
  episodeIds: z.array(z.string().min(1)).min(1, 'At least one episode ID is required').max(100, 'Maximum 100 episodes allowed'),
});

export const validateBulkFavoriteOperation = (data: any): BulkFavoriteOperation => {
  return BulkFavoriteOperationSchema.parse(data);
};

// Favorite playlist creation
export interface FavoritePlaylist {
  name: string;
  description?: string;
  episodeIds: string[];
  isPublic: boolean;
}

export const FavoritePlaylistSchema = z.object({
  name: z.string().min(1, 'Playlist name is required').max(100, 'Playlist name too long'),
  description: z.string().max(500, 'Description too long').optional(),
  episodeIds: z.array(z.string().min(1)).min(1, 'At least one episode is required').max(500, 'Maximum 500 episodes allowed'),
  isPublic: z.boolean().default(false),
});

export const validateFavoritePlaylist = (data: any): FavoritePlaylist => {
  return FavoritePlaylistSchema.parse(data);
};

// Favorite export format
export interface FavoriteExport {
  favorites: Array<{
    episodeTitle: string;
    episodeDescription: string;
    channelTitle: string;
    category: string;
    duration: number;
    favoritedAt: string;
    audioUrl: string;
  }>;
  exportedAt: string;
  totalCount: number;
}

// Favorite recommendations
export interface FavoriteRecommendation {
  episodeId: string;
  title: string;
  channelTitle: string;
  category: string;
  score: number;
  reason: string;
}

// Error types
export class FavoriteError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'FavoriteError';
  }
}

export class FavoriteNotFoundError extends FavoriteError {
  constructor() {
    super('Favorite not found', 'FAVORITE_NOT_FOUND');
  }
}

export class EpisodeNotFoundError extends FavoriteError {
  constructor() {
    super('Episode not found', 'EPISODE_NOT_FOUND');
  }
}

export class DuplicateFavoriteError extends FavoriteError {
  constructor() {
    super('Episode is already in favorites', 'DUPLICATE_FAVORITE');
  }
}

export class FavoriteAccessDeniedError extends FavoriteError {
  constructor() {
    super('Access denied to this favorite', 'ACCESS_DENIED');
  }
}

export class FavoriteLimitExceededError extends FavoriteError {
  constructor() {
    super('Maximum favorites limit exceeded', 'LIMIT_EXCEEDED');
  }
}

// Utility functions for favorite management
export const calculateFavoriteStats = (favorites: FavoriteWithEpisode[]): FavoriteStats => {
  const totalFavorites = favorites.length;
  const now = new Date();
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  
  const favoritesThisMonth = favorites.filter(
    fav => fav.favoritedAt >= thisMonth
  ).length;
  
  const totalDuration = favorites.reduce(
    (sum, fav) => sum + fav.episode.duration, 0
  );
  const averageDuration = totalFavorites > 0 ? totalDuration / totalFavorites : 0;
  
  // Calculate top categories
  const categoryCount = new Map<string, number>();
  favorites.forEach(fav => {
    const category = fav.episode.channel.category;
    categoryCount.set(category, (categoryCount.get(category) || 0) + 1);
  });
  
  const topCategories = Array.from(categoryCount.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  
  // Calculate top channels
  const channelCount = new Map<string, { title: string; count: number }>();
  favorites.forEach(fav => {
    const channelId = fav.episode.channelId;
    const channelTitle = fav.episode.channel.title;
    const existing = channelCount.get(channelId);
    channelCount.set(channelId, {
      title: channelTitle,
      count: (existing?.count || 0) + 1,
    });
  });
  
  const topChannels = Array.from(channelCount.entries())
    .map(([channelId, { title, count }]) => ({
      channelId,
      channelTitle: title,
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  
  return {
    totalFavorites,
    favoritesThisMonth,
    averageDuration,
    topCategories,
    topChannels,
  };
};

export const generateFavoriteRecommendations = (
  userFavorites: FavoriteWithEpisode[],
  allEpisodes: any[]
): FavoriteRecommendation[] => {
  // Simple recommendation algorithm based on user's favorite categories and channels
  const favoriteCategories = new Set(
    userFavorites.map(fav => fav.episode.channel.category)
  );
  const favoriteChannels = new Set(
    userFavorites.map(fav => fav.episode.channelId)
  );
  const favoriteEpisodeIds = new Set(
    userFavorites.map(fav => fav.episodeId)
  );
  
  const recommendations: FavoriteRecommendation[] = [];
  
  allEpisodes.forEach(episode => {
    // Skip if already favorited
    if (favoriteEpisodeIds.has(episode.id)) return;
    
    let score = 0;
    let reason = '';
    
    // Score based on category match
    if (favoriteCategories.has(episode.channel.category)) {
      score += 0.6;
      reason = `Similar to your favorite ${episode.channel.category} content`;
    }
    
    // Score based on channel match
    if (favoriteChannels.has(episode.channelId)) {
      score += 0.8;
      reason = `From ${episode.channel.title}, a channel you follow`;
    }
    
    // Only recommend if score is above threshold
    if (score > 0.5) {
      recommendations.push({
        episodeId: episode.id,
        title: episode.title,
        channelTitle: episode.channel.title,
        category: episode.channel.category,
        score,
        reason,
      });
    }
  });
  
  return recommendations
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
};

// Constants
export const FAVORITE_CONSTANTS = {
  MAX_FAVORITES_PER_USER: 10000,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  BULK_OPERATION_LIMIT: 100,
  MAX_PLAYLIST_SIZE: 500,
  RECOMMENDATION_LIMIT: 10,
} as const;