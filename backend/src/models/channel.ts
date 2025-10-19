import { PodcastChannel } from '@prisma/client';
import { ValidationError } from '../middleware/error';

export interface CreateChannelData {
  title: string;
  description: string;
  coverImageUrl?: string;
  category: string;
  authorName: string;
  authorEmail?: string;
  websiteUrl?: string;
  rssUrl?: string;
}

export interface ChannelSearchParams {
  search?: string;
  category?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface SafeChannel {
  id: string;
  title: string;
  description: string;
  coverImageUrl?: string | null;
  category: string;
  language: string;
  authorName: string;
  authorEmail?: string | null;
  websiteUrl?: string | null;
  rssUrl?: string | null;
  isActive: boolean;
  subscriberCount: number;
  episodeCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PopularityMetrics {
  subscriberCount: number;
  episodeCount: number;
  avgListenTime: number;
  recentActivity: number;
}

export class ChannelModel {
  private static readonly VALID_CATEGORIES = [
    'technology',
    'business',
    'education',
    'entertainment',
    'news',
    'health',
    'science',
    'arts',
    'sports',
    'music',
    'comedy',
    'history',
    'politics',
    'religion',
    'society',
    'true-crime',
    'fiction',
    'self-improvement',
    'travel',
    'food',
  ];

  private static readonly VALID_SORT_FIELDS = [
    'title',
    'createdAt',
    'updatedAt',
    'subscriberCount',
    'episodeCount',
    'subscribers', // Alias for subscriberCount
    'episodes', // Alias for episodeCount
    'recent', // Alias for updatedAt
  ];

  /**
   * Validate channel creation data
   */
  static validateChannelData(data: any): asserts data is CreateChannelData {
    const errors: Record<string, string> = {};

    // Title validation
    if (!data.title) {
      errors.title = 'Title is required';
    } else if (typeof data.title !== 'string') {
      errors.title = 'Title must be a string';
    } else if (data.title.length < 2) {
      errors.title = 'Title must be at least 2 characters long';
    } else if (data.title.length > 200) {
      errors.title = 'Title must not exceed 200 characters';
    }

    // Description validation
    if (!data.description) {
      errors.description = 'Description is required';
    } else if (typeof data.description !== 'string') {
      errors.description = 'Description must be a string';
    } else if (data.description.length < 10) {
      errors.description = 'Description must be at least 10 characters long';
    } else if (data.description.length > 2000) {
      errors.description = 'Description must not exceed 2000 characters';
    }

    // Category validation
    if (!data.category) {
      errors.category = 'Category is required';
    } else if (!this.VALID_CATEGORIES.includes(data.category)) {
      errors.category = `Category must be one of: ${this.VALID_CATEGORIES.join(', ')}`;
    }

    // Author name validation
    if (!data.authorName) {
      errors.authorName = 'Author name is required';
    } else if (typeof data.authorName !== 'string') {
      errors.authorName = 'Author name must be a string';
    } else if (data.authorName.length < 2) {
      errors.authorName = 'Author name must be at least 2 characters long';
    } else if (data.authorName.length > 100) {
      errors.authorName = 'Author name must not exceed 100 characters';
    }

    // Optional URL validations
    if (data.coverImageUrl && !this.isValidUrl(data.coverImageUrl)) {
      errors.coverImageUrl = 'Cover image URL must be a valid URL';
    }

    if (data.websiteUrl && !this.isValidUrl(data.websiteUrl)) {
      errors.websiteUrl = 'Website URL must be a valid URL';
    }

    if (data.rssUrl && !this.isValidUrl(data.rssUrl)) {
      errors.rssUrl = 'RSS URL must be a valid URL';
    }

    // Email validation
    if (data.authorEmail && !this.isValidEmail(data.authorEmail)) {
      errors.authorEmail = 'Author email must be a valid email address';
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError('Channel validation failed', errors);
    }
  }

  /**
   * Validate search parameters
   */
  static validateSearchParams(params: any): asserts params is ChannelSearchParams {
    const errors: Record<string, string> = {};

    // Sort field validation
    if (params.sort && !this.VALID_SORT_FIELDS.includes(params.sort)) {
      errors.sort = `Sort field must be one of: ${this.VALID_SORT_FIELDS.join(', ')}`;
    }

    // Order validation
    if (params.order && !['asc', 'desc'].includes(params.order)) {
      errors.order = 'Order must be either "asc" or "desc"';
    }

    // Pagination validation
    if (params.page !== undefined) {
      const page = parseInt(String(params.page), 10);
      if (isNaN(page) || page < 1) {
        errors.page = 'Page must be a positive integer';
      }
    }

    if (params.limit !== undefined) {
      const limit = parseInt(String(params.limit), 10);
      if (isNaN(limit) || limit < 1 || limit > 100) {
        errors.limit = 'Limit must be between 1 and 100';
      }
    }

    // Category validation
    if (params.category && !this.VALID_CATEGORIES.includes(params.category)) {
      errors.category = `Category must be one of: ${this.VALID_CATEGORIES.join(', ')}`;
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError('Search parameters validation failed', errors);
    }
  }

  /**
   * Remove sensitive fields from channel object
   */
  static sanitizeChannelData(channel: any): SafeChannel {
    const {
      internalNotes,
      adminFlags,
      ...safeChannel
    } = channel;
    
    return safeChannel;
  }

  /**
   * Get list of valid categories
   */
  static getValidCategories(): string[] {
    return [...this.VALID_CATEGORIES];
  }

  /**
   * Generate URL-friendly slug from title
   */
  static generateSlug(title: string): string {
    if (!title || title.trim().length === 0) {
      return 'untitled';
    }

    return title
      .toLowerCase()
      .trim()
      // Remove non-alphanumeric characters except spaces and hyphens
      .replace(/[^\w\s-]/g, '')
      // Replace spaces with hyphens
      .replace(/\s+/g, '-')
      // Remove multiple consecutive hyphens
      .replace(/-+/g, '-')
      // Remove leading/trailing hyphens
      .replace(/^-+|-+$/g, '')
      // Truncate to 50 characters
      .substring(0, 50)
      // Remove trailing hyphen if truncated
      .replace(/-+$/, '') || 'untitled';
  }

  /**
   * Calculate popularity score based on various metrics
   */
  static calculatePopularityScore(metrics: PopularityMetrics): number {
    const {
      subscriberCount,
      episodeCount,
      avgListenTime,
      recentActivity,
    } = metrics;

    // Weighted scoring algorithm
    const subscriberWeight = 0.4;
    const episodeWeight = 0.2;
    const listenTimeWeight = 0.2;
    const activityWeight = 0.2;

    // Normalize values (simple linear scaling)
    const normalizedSubscribers = Math.min(subscriberCount / 10000, 1); // Cap at 10k
    const normalizedEpisodes = Math.min(episodeCount / 100, 1); // Cap at 100
    const normalizedListenTime = Math.min(avgListenTime / 3600, 1); // Cap at 1 hour
    const normalizedActivity = Math.min(recentActivity, 1); // Already 0-1

    const score = (
      normalizedSubscribers * subscriberWeight +
      normalizedEpisodes * episodeWeight +
      normalizedListenTime * listenTimeWeight +
      normalizedActivity * activityWeight
    ) * 100;

    return Math.round(score);
  }

  /**
   * Get category display name (for internationalization)
   */
  static getCategoryDisplayName(category: string, locale = 'zh-CN'): string {
    const categoryNames: Record<string, Record<string, string>> = {
      'zh-CN': {
        technology: '科技',
        business: '商业',
        education: '教育',
        entertainment: '娱乐',
        news: '新闻',
        health: '健康',
        science: '科学',
        arts: '艺术',
        sports: '体育',
        music: '音乐',
        comedy: '喜剧',
        history: '历史',
        politics: '政治',
        religion: '宗教',
        society: '社会',
        'true-crime': '真实犯罪',
        fiction: '小说',
        'self-improvement': '自我提升',
        travel: '旅行',
        food: '美食',
      },
      'en': {
        technology: 'Technology',
        business: 'Business',
        education: 'Education',
        entertainment: 'Entertainment',
        news: 'News',
        health: 'Health',
        science: 'Science',
        arts: 'Arts',
        sports: 'Sports',
        music: 'Music',
        comedy: 'Comedy',
        history: 'History',
        politics: 'Politics',
        religion: 'Religion',
        society: 'Society',
        'true-crime': 'True Crime',
        fiction: 'Fiction',
        'self-improvement': 'Self Improvement',
        travel: 'Travel',
        food: 'Food',
      },
    };

    return categoryNames[locale]?.[category] || category;
  }

  /**
   * Validate URL format
   */
  private static isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Validate email format
   */
  private static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Convert sort alias to actual field name
   */
  static normalizeSortField(sort: string): string {
    const sortMapping: Record<string, string> = {
      subscribers: 'subscriberCount',
      episodes: 'episodeCount',
      recent: 'updatedAt',
    };

    return sortMapping[sort] || sort;
  }
}