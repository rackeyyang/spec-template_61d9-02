import { Episode } from '@prisma/client';
import { ValidationError } from '../middleware/error';

export interface CreateEpisodeData {
  channelId: string;
  title: string;
  description: string;
  audioUrl: string;
  duration?: number;
  fileSize?: number;
  episodeNumber?: number;
  seasonNumber?: number;
  publishedAt: Date;
}

export interface UpdateProgressData {
  progress: number;
  completed: boolean;
}

export interface EpisodeSearchParams {
  search?: string;
  channelId?: string;
  minDuration?: number;
  maxDuration?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface SafeEpisode {
  id: string;
  channelId: string;
  title: string;
  description: string;
  audioUrl: string;
  duration?: number | null;
  fileSize?: bigint | null;
  episodeNumber?: number | null;
  seasonNumber?: number | null;
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AudioMetadata {
  format: string;
  filename: string;
  extension: string;
  estimatedBitrate?: number;
}

export class EpisodeModel {
  private static readonly VALID_SORT_FIELDS = [
    'title',
    'publishedAt',
    'createdAt',
    'duration',
    'episodeNumber',
    'recent', // Alias for publishedAt desc
  ];

  private static readonly SUPPORTED_AUDIO_FORMATS = [
    'mp3',
    'wav',
    'aac',
    'm4a',
    'ogg',
    'flac',
    'wma',
  ];

  /**
   * Validate episode creation data
   */
  static validateEpisodeData(data: any): asserts data is CreateEpisodeData {
    const errors: Record<string, string> = {};

    // Channel ID validation
    if (!data.channelId) {
      errors.channelId = 'Channel ID is required';
    } else if (typeof data.channelId !== 'string') {
      errors.channelId = 'Channel ID must be a string';
    }

    // Title validation
    if (!data.title) {
      errors.title = 'Title is required';
    } else if (typeof data.title !== 'string') {
      errors.title = 'Title must be a string';
    } else if (data.title.length < 2) {
      errors.title = 'Title must be at least 2 characters long';
    } else if (data.title.length > 300) {
      errors.title = 'Title must not exceed 300 characters';
    }

    // Description validation
    if (!data.description) {
      errors.description = 'Description is required';
    } else if (typeof data.description !== 'string') {
      errors.description = 'Description must be a string';
    } else if (data.description.length < 10) {
      errors.description = 'Description must be at least 10 characters long';
    } else if (data.description.length > 5000) {
      errors.description = 'Description must not exceed 5000 characters';
    }

    // Audio URL validation
    if (!data.audioUrl) {
      errors.audioUrl = 'Audio URL is required';
    } else if (!this.isValidUrl(data.audioUrl)) {
      errors.audioUrl = 'Audio URL must be a valid URL';
    }

    // Duration validation (optional)
    if (data.duration !== undefined) {
      const duration = parseInt(String(data.duration), 10);
      if (isNaN(duration) || duration < 0) {
        errors.duration = 'Duration must be a non-negative number (in seconds)';
      } else if (duration > 86400) { // 24 hours
        errors.duration = 'Duration cannot exceed 24 hours';
      }
    }

    // File size validation (optional)
    if (data.fileSize !== undefined) {
      const fileSize = parseInt(String(data.fileSize), 10);
      if (isNaN(fileSize) || fileSize < 0) {
        errors.fileSize = 'File size must be a non-negative number (in bytes)';
      } else if (fileSize > 1073741824) { // 1GB
        errors.fileSize = 'File size cannot exceed 1GB';
      }
    }

    // Episode number validation (optional)
    if (data.episodeNumber !== undefined) {
      const episodeNumber = parseInt(String(data.episodeNumber), 10);
      if (isNaN(episodeNumber) || episodeNumber < 1) {
        errors.episodeNumber = 'Episode number must be a positive integer';
      }
    }

    // Season number validation (optional)
    if (data.seasonNumber !== undefined) {
      const seasonNumber = parseInt(String(data.seasonNumber), 10);
      if (isNaN(seasonNumber) || seasonNumber < 1) {
        errors.seasonNumber = 'Season number must be a positive integer';
      }
    }

    // Published date validation
    if (!data.publishedAt) {
      errors.publishedAt = 'Published date is required';
    } else {
      const publishedAt = new Date(data.publishedAt);
      if (isNaN(publishedAt.getTime())) {
        errors.publishedAt = 'Published date must be a valid date';
      } else if (publishedAt > new Date()) {
        errors.publishedAt = 'Published date cannot be in the future';
      }
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError('Episode validation failed', errors);
    }
  }

  /**
   * Validate progress update data
   */
  static validateProgressData(data: any): asserts data is UpdateProgressData {
    const errors: Record<string, string> = {};

    // Progress validation
    if (data.progress === undefined || data.progress === null) {
      errors.progress = 'Progress is required';
    } else {
      const progress = parseInt(String(data.progress), 10);
      if (isNaN(progress) || progress < 0) {
        errors.progress = 'Progress must be a non-negative number (in seconds)';
      }
    }

    // Completed validation
    if (data.completed === undefined || data.completed === null) {
      errors.completed = 'Completed status is required';
    } else if (typeof data.completed !== 'boolean') {
      errors.completed = 'Completed must be a boolean value';
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError('Progress data validation failed', errors);
    }
  }

  /**
   * Validate search parameters
   */
  static validateSearchParams(params: any): asserts params is EpisodeSearchParams {
    const errors: Record<string, string> = {};

    // Duration range validation
    if (params.minDuration !== undefined && params.maxDuration !== undefined) {
      const minDuration = parseInt(String(params.minDuration), 10);
      const maxDuration = parseInt(String(params.maxDuration), 10);
      
      if (!isNaN(minDuration) && !isNaN(maxDuration) && minDuration > maxDuration) {
        errors.duration = 'Minimum duration cannot be greater than maximum duration';
      }
    }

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

    if (Object.keys(errors).length > 0) {
      throw new ValidationError('Search parameters validation failed', errors);
    }
  }

  /**
   * Format duration in seconds to human readable format (MM:SS or HH:MM:SS)
   */
  static formatDuration(seconds: number): string {
    if (seconds < 0) return '0:00';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
  }

  /**
   * Parse human readable duration to seconds
   */
  static parseDuration(duration: string): number {
    const parts = duration.split(':').map(part => parseInt(part, 10));
    
    if (parts.some(part => isNaN(part) || part < 0)) {
      throw new ValidationError('Invalid duration format');
    }

    if (parts.length === 1) {
      // Just seconds
      return parts[0];
    } else if (parts.length === 2) {
      // MM:SS
      const [minutes, seconds] = parts;
      if (seconds >= 60) {
        throw new ValidationError('Seconds cannot be 60 or greater');
      }
      return minutes * 60 + seconds;
    } else if (parts.length === 3) {
      // HH:MM:SS
      const [hours, minutes, seconds] = parts;
      if (minutes >= 60 || seconds >= 60) {
        throw new ValidationError('Minutes and seconds cannot be 60 or greater');
      }
      return hours * 3600 + minutes * 60 + seconds;
    } else {
      throw new ValidationError('Invalid duration format');
    }
  }

  /**
   * Calculate progress percentage
   */
  static calculateProgress(currentTime: number, totalDuration: number): number {
    if (totalDuration <= 0) return 0;
    const percentage = (currentTime / totalDuration) * 100;
    return Math.min(100, Math.round(percentage));
  }

  /**
   * Generate transcript with timestamps
   */
  static generateTranscriptTimestamps(transcript: string, duration: number): string {
    if (!transcript || transcript.trim().length === 0) {
      return '';
    }

    const sentences = transcript.split(/[.!?]+/).filter(s => s.trim().length > 0);
    if (sentences.length === 0) return transcript;

    const timePerSentence = duration / sentences.length;
    let result = '';
    
    sentences.forEach((sentence, index) => {
      const timestamp = Math.floor(index * timePerSentence);
      const formattedTime = this.formatDuration(timestamp);
      result += `[${formattedTime}] ${sentence.trim()}.\n`;
    });

    return result.trim();
  }

  /**
   * Extract audio metadata from URL
   */
  static extractAudioMetadata(audioUrl: string): AudioMetadata {
    try {
      const url = new URL(audioUrl);
      const pathname = url.pathname;
      const filename = pathname.split('/').pop() || 'unknown';
      const extension = pathname.includes('.') ? pathname.substring(pathname.lastIndexOf('.')) : '';
      const format = extension ? extension.substring(1).toLowerCase() : 'unknown';

      return {
        format,
        filename,
        extension,
      };
    } catch {
      return {
        format: 'unknown',
        filename: 'unknown',
        extension: '',
      };
    }
  }

  /**
   * Check if audio format is supported
   */
  static isSupportedAudioFormat(format: string): boolean {
    return this.SUPPORTED_AUDIO_FORMATS.includes(format.toLowerCase());
  }

  /**
   * Generate episode slug from title and episode number
   */
  static generateSlug(title: string, episodeNumber?: number): string {
    let slug = title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '')
      .substring(0, 50)
      .replace(/-+$/, '');

    if (episodeNumber) {
      slug = `episode-${episodeNumber}-${slug}`;
    }

    return slug || 'untitled-episode';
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
   * Convert sort alias to actual field name
   */
  static normalizeSortField(sort: string): string {
    const sortMapping: Record<string, string> = {
      recent: 'publishedAt',
    };

    return sortMapping[sort] || sort;
  }

  /**
   * Get estimated file size from duration and bitrate
   */
  static estimateFileSize(durationSeconds: number, bitrate = 128): number {
    // bitrate in kbps, return size in bytes
    return Math.round((durationSeconds * bitrate * 1000) / 8);
  }

  /**
   * Get estimated duration from file size and bitrate
   */
  static estimateDuration(fileSizeBytes: number, bitrate = 128): number {
    // bitrate in kbps, return duration in seconds
    return Math.round((fileSizeBytes * 8) / (bitrate * 1000));
  }
}