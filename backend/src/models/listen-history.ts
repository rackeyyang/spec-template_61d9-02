import { z } from 'zod';

// Validation schemas
export const listenHistorySchema = z.object({
  episodeId: z.string().min(1, 'Episode ID must be a non-empty string'),
  progressSeconds: z.number()
    .min(0, 'Progress seconds must be non-negative')
    .max(86400 * 7, 'Progress seconds exceeds maximum allowed duration'), // 7 days max
  completed: z.boolean().optional(),
});

export const listenHistoryUpdateSchema = z.object({
  progressSeconds: z.number()
    .min(0, 'Progress seconds must be non-negative')
    .max(86400 * 7, 'Progress seconds exceeds maximum allowed duration'),
  completed: z.boolean().optional(),
});

export const listenHistoryQuerySchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
  completed: z.boolean().optional(),
  sortBy: z.enum(['lastListenedAt', 'createdAt', 'progressSeconds']).default('lastListenedAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

// Types
export interface ListenHistoryData {
  episodeId: string;
  progressSeconds: number;
  completed?: boolean;
}

export interface ListenHistoryUpdate {
  progressSeconds: number;
  completed?: boolean;
}

export interface ListenHistoryQuery {
  page?: number;
  limit?: number;
  completed?: boolean;
  sortBy?: 'lastListenedAt' | 'createdAt' | 'progressSeconds';
  order?: 'asc' | 'desc';
}

export interface ListenHistoryWithEpisode {
  id: string;
  userId: string;
  episodeId: string;
  progressSeconds: number;
  completed: boolean;
  lastListenedAt: Date;
  listenCount: number;
  createdAt: Date;
  updatedAt: Date;
  episode?: {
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

// Validation functions
export function validateListenHistoryData(data: any): ListenHistoryData {
  // Check required fields
  if (!data.episodeId) {
    throw new Error('Episode ID is required');
  }

  if (data.progressSeconds === undefined || data.progressSeconds === null) {
    throw new Error('Progress seconds is required');
  }

  // Type validation
  if (typeof data.episodeId !== 'string') {
    throw new Error('Episode ID must be a string');
  }

  if (data.episodeId.trim() === '') {
    throw new Error('Episode ID must be a non-empty string');
  }

  if (typeof data.progressSeconds !== 'number') {
    throw new Error('Progress seconds must be a number');
  }

  if (data.completed !== undefined && typeof data.completed !== 'boolean') {
    throw new Error('Completed must be a boolean');
  }

  // Value validation
  if (data.progressSeconds < 0) {
    throw new Error('Progress seconds must be non-negative');
  }

  if (data.progressSeconds > 86400 * 7) { // 7 days in seconds
    throw new Error('Progress seconds exceeds maximum allowed duration');
  }

  return {
    episodeId: data.episodeId.trim(),
    progressSeconds: data.progressSeconds,
    completed: data.completed,
  };
}

export function validateListenHistoryUpdate(data: any): ListenHistoryUpdate {
  if (data.progressSeconds === undefined || data.progressSeconds === null) {
    throw new Error('Progress seconds is required');
  }

  if (typeof data.progressSeconds !== 'number') {
    throw new Error('Progress seconds must be a number');
  }

  if (data.completed !== undefined && typeof data.completed !== 'boolean') {
    throw new Error('Completed must be a boolean');
  }

  if (data.progressSeconds < 0) {
    throw new Error('Progress seconds must be non-negative');
  }

  if (data.progressSeconds > 86400 * 7) {
    throw new Error('Progress seconds exceeds maximum allowed duration');
  }

  return {
    progressSeconds: data.progressSeconds,
    completed: data.completed,
  };
}

export function validateListenHistoryQuery(query: any): ListenHistoryQuery {
  const result: ListenHistoryQuery = {};

  if (query.page !== undefined) {
    const page = parseInt(query.page);
    if (isNaN(page) || page < 1) {
      throw new Error('Page must be a positive integer');
    }
    result.page = page;
  }

  if (query.limit !== undefined) {
    const limit = parseInt(query.limit);
    if (isNaN(limit) || limit < 1 || limit > 100) {
      throw new Error('Limit must be between 1 and 100');
    }
    result.limit = limit;
  }

  if (query.completed !== undefined) {
    if (query.completed === 'true') {
      result.completed = true;
    } else if (query.completed === 'false') {
      result.completed = false;
    } else if (typeof query.completed === 'boolean') {
      result.completed = query.completed;
    } else {
      throw new Error('Completed must be a boolean');
    }
  }

  if (query.sortBy !== undefined) {
    if (!['lastListenedAt', 'createdAt', 'progressSeconds'].includes(query.sortBy)) {
      throw new Error('Invalid sortBy parameter');
    }
    result.sortBy = query.sortBy;
  }

  if (query.order !== undefined) {
    if (!['asc', 'desc'].includes(query.order)) {
      throw new Error('Order must be asc or desc');
    }
    result.order = query.order;
  }

  return result;
}

// Utility functions
export function sanitizeListenHistory(data: any): ListenHistoryWithEpisode {
  return {
    id: data.id,
    userId: data.userId,
    episodeId: data.episodeId,
    progressSeconds: data.progressSeconds,
    completed: data.completed,
    lastListenedAt: data.lastListenedAt,
    listenCount: data.listenCount,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    episode: data.episode ? {
      id: data.episode.id,
      title: data.episode.title,
      description: data.episode.description,
      audioUrl: data.episode.audioUrl,
      duration: data.episode.duration,
      publishedAt: data.episode.publishedAt,
      channel: {
        id: data.episode.channel.id,
        name: data.episode.channel.name,
        imageUrl: data.episode.channel.imageUrl,
      },
    } : undefined,
  };
}

export function calculateProgress(progressSeconds: number, totalDuration: number): number {
  if (totalDuration <= 0) {
    return 0;
  }

  if (progressSeconds <= 0) {
    return 0;
  }

  const progress = (progressSeconds / totalDuration) * 100;
  return Math.min(100, Math.round(progress * 100) / 100); // Round to 2 decimal places, cap at 100%
}

export function isEpisodeCompleted(progressSeconds: number, totalDuration: number, threshold: number = 0.95): boolean {
  if (totalDuration <= 0) {
    return false;
  }

  if (progressSeconds <= 0) {
    return false;
  }

  const progress = progressSeconds / totalDuration;
  return progress >= threshold;
}

export function formatListenTime(seconds: number): string {
  if (seconds <= 0) {
    return '0m';
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes}m`;
}

export function getListenStreak(historyEntries: { lastListenedAt: Date }[], today: Date = new Date()): number {
  if (historyEntries.length === 0) {
    return 0;
  }

  // Group entries by date (ignore time)
  const dateGroups = new Map<string, boolean>();
  
  historyEntries.forEach(entry => {
    const entryDate = new Date(entry.lastListenedAt);
    if (entryDate <= today) { // Don't count future dates
      const dateKey = entryDate.toISOString().split('T')[0];
      dateGroups.set(dateKey, true);
    }
  });

  // Convert to sorted array of dates
  const uniqueDates = Array.from(dateGroups.keys())
    .map(dateStr => new Date(dateStr))
    .sort((a, b) => b.getTime() - a.getTime()); // Most recent first

  if (uniqueDates.length === 0) {
    return 0;
  }

  let streak = 0;
  let currentDate = new Date(today);
  currentDate.setHours(0, 0, 0, 0); // Start of today

  // Check consecutive days backwards from today
  for (let i = 0; i < uniqueDates.length; i++) {
    const checkDate = new Date(currentDate);
    checkDate.setDate(checkDate.getDate() - i);
    
    const checkDateStr = checkDate.toISOString().split('T')[0];
    const hasActivity = uniqueDates.some(date => 
      date.toISOString().split('T')[0] === checkDateStr
    );

    if (hasActivity) {
      streak++;
    } else {
      break; // Streak broken
    }
  }

  return streak;
}

// Progress calculation helpers
export function getProgressPercentage(progressSeconds: number, duration: number): number {
  return calculateProgress(progressSeconds, duration);
}

export function getRemainingTime(progressSeconds: number, duration: number): number {
  return Math.max(0, duration - progressSeconds);
}

export function getEstimatedTimeToComplete(progressSeconds: number, duration: number, averageSpeed: number = 1): number {
  const remaining = getRemainingTime(progressSeconds, duration);
  return remaining / averageSpeed;
}

// Statistics helpers
export function calculateAverageProgress(historyEntries: { progressSeconds: number; episode: { duration: number } }[]): number {
  if (historyEntries.length === 0) {
    return 0;
  }

  const totalProgress = historyEntries.reduce((sum, entry) => {
    return sum + calculateProgress(entry.progressSeconds, entry.episode.duration);
  }, 0);

  return Math.round((totalProgress / historyEntries.length) * 100) / 100;
}

export function getTotalListenTime(historyEntries: { progressSeconds: number }[]): number {
  return historyEntries.reduce((sum, entry) => sum + entry.progressSeconds, 0);
}

export function getCompletedEpisodesCount(historyEntries: { progressSeconds: number; episode: { duration: number } }[]): number {
  return historyEntries.filter(entry => 
    isEpisodeCompleted(entry.progressSeconds, entry.episode.duration)
  ).length;
}

export function getFavoriteCategory(historyEntries: { episode: { channel: { category: string } } }[]): string {
  if (historyEntries.length === 0) {
    return 'Unknown';
  }

  const categoryCount = new Map<string, number>();
  
  historyEntries.forEach(entry => {
    const category = entry.episode.channel.category;
    categoryCount.set(category, (categoryCount.get(category) || 0) + 1);
  });

  let maxCount = 0;
  let favoriteCategory = 'Unknown';

  categoryCount.forEach((count, category) => {
    if (count > maxCount) {
      maxCount = count;
      favoriteCategory = category;
    }
  });

  return favoriteCategory;
}