import { ChannelModel } from '../../../src/models/channel';
import { ValidationError } from '../../../src/middleware/error';

describe('Channel Model', () => {
  describe('validateChannelData', () => {
    it('should validate correct channel data', () => {
      const channelData = {
        title: 'Tech Talk Podcast',
        description: 'A podcast about technology and innovation',
        coverImageUrl: 'https://example.com/cover.jpg',
        category: 'technology',
        authorName: 'John Doe',
        authorEmail: 'john@example.com',
        websiteUrl: 'https://techtalk.com',
        rssUrl: 'https://techtalk.com/rss',
      };

      expect(() => ChannelModel.validateChannelData(channelData)).not.toThrow();
    });

    it('should reject missing required fields', () => {
      const channelData = {
        description: 'A podcast about technology',
        // Missing title, category, authorName
      };

      expect(() => ChannelModel.validateChannelData(channelData as any)).toThrow(ValidationError);
    });

    it('should reject invalid title length', () => {
      const channelData = {
        title: 'A', // Too short
        description: 'A podcast about technology',
        category: 'technology',
        authorName: 'John Doe',
      };

      expect(() => ChannelModel.validateChannelData(channelData)).toThrow(ValidationError);

      const longTitleData = {
        title: 'A'.repeat(201), // Too long
        description: 'A podcast about technology',
        category: 'technology',
        authorName: 'John Doe',
      };

      expect(() => ChannelModel.validateChannelData(longTitleData)).toThrow(ValidationError);
    });

    it('should reject invalid category', () => {
      const channelData = {
        title: 'Tech Talk Podcast',
        description: 'A podcast about technology',
        category: 'invalid-category',
        authorName: 'John Doe',
      };

      expect(() => ChannelModel.validateChannelData(channelData)).toThrow(ValidationError);
    });

    it('should reject invalid URLs', () => {
      const channelData = {
        title: 'Tech Talk Podcast',
        description: 'A podcast about technology',
        category: 'technology',
        authorName: 'John Doe',
        coverImageUrl: 'not-a-url',
      };

      expect(() => ChannelModel.validateChannelData(channelData)).toThrow(ValidationError);
    });

    it('should reject invalid email format', () => {
      const channelData = {
        title: 'Tech Talk Podcast',
        description: 'A podcast about technology',
        category: 'technology',
        authorName: 'John Doe',
        authorEmail: 'invalid-email',
      };

      expect(() => ChannelModel.validateChannelData(channelData)).toThrow(ValidationError);
    });

    it('should allow optional fields to be undefined', () => {
      const channelData = {
        title: 'Tech Talk Podcast',
        description: 'A podcast about technology',
        category: 'technology',
        authorName: 'John Doe',
        // Optional fields not provided
      };

      expect(() => ChannelModel.validateChannelData(channelData)).not.toThrow();
    });
  });

  describe('validateSearchParams', () => {
    it('should validate correct search parameters', () => {
      const searchParams = {
        search: 'technology',
        category: 'technology',
        sort: 'title',
        order: 'asc',
        page: 1,
        limit: 20,
      };

      expect(() => ChannelModel.validateSearchParams(searchParams)).not.toThrow();
    });

    it('should reject invalid sort field', () => {
      const searchParams = {
        sort: 'invalid-field',
        order: 'asc',
      };

      expect(() => ChannelModel.validateSearchParams(searchParams)).toThrow(ValidationError);
    });

    it('should reject invalid order value', () => {
      const searchParams = {
        sort: 'title',
        order: 'invalid-order',
      };

      expect(() => ChannelModel.validateSearchParams(searchParams)).toThrow(ValidationError);
    });

    it('should reject invalid pagination values', () => {
      const invalidPageParams = {
        page: 0, // Invalid page
        limit: 20,
      };

      expect(() => ChannelModel.validateSearchParams(invalidPageParams)).toThrow(ValidationError);

      const invalidLimitParams = {
        page: 1,
        limit: 101, // Exceeds maximum
      };

      expect(() => ChannelModel.validateSearchParams(invalidLimitParams)).toThrow(ValidationError);
    });

    it('should allow empty search parameters', () => {
      const emptyParams = {};

      expect(() => ChannelModel.validateSearchParams(emptyParams)).not.toThrow();
    });
  });

  describe('sanitizeChannelData', () => {
    it('should remove sensitive fields from channel object', () => {
      const channel = {
        id: '1',
        title: 'Tech Talk Podcast',
        description: 'A podcast about technology',
        coverImageUrl: 'https://example.com/cover.jpg',
        category: 'technology',
        authorName: 'John Doe',
        authorEmail: 'john@example.com',
        websiteUrl: 'https://techtalk.com',
        rssUrl: 'https://techtalk.com/rss',
        isActive: true,
        subscriberCount: 1000,
        episodeCount: 50,
        createdAt: new Date(),
        updatedAt: new Date(),
        // Sensitive fields that should be removed in public API
        internalNotes: 'Internal admin notes',
        adminFlags: ['featured', 'verified'],
      };

      const sanitized = ChannelModel.sanitizeChannelData(channel);

      expect(sanitized).not.toHaveProperty('internalNotes');
      expect(sanitized).not.toHaveProperty('adminFlags');
      expect(sanitized).toHaveProperty('id');
      expect(sanitized).toHaveProperty('title');
      expect(sanitized).toHaveProperty('subscriberCount');
    });

    it('should handle channel object without sensitive fields', () => {
      const channel = {
        id: '1',
        title: 'Tech Talk Podcast',
        description: 'A podcast about technology',
        category: 'technology',
        authorName: 'John Doe',
        subscriberCount: 1000,
        episodeCount: 50,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const sanitized = ChannelModel.sanitizeChannelData(channel);

      expect(sanitized).toEqual(channel);
    });
  });

  describe('getValidCategories', () => {
    it('should return array of valid categories', () => {
      const categories = ChannelModel.getValidCategories();

      expect(Array.isArray(categories)).toBe(true);
      expect(categories.length).toBeGreaterThan(0);
      expect(categories).toContain('technology');
      expect(categories).toContain('business');
      expect(categories).toContain('education');
    });

    it('should return consistent categories', () => {
      const categories1 = ChannelModel.getValidCategories();
      const categories2 = ChannelModel.getValidCategories();

      expect(categories1).toEqual(categories2);
    });
  });

  describe('generateSlug', () => {
    it('should generate URL-friendly slug from title', () => {
      const title = 'Tech Talk Podcast: Innovation & Future';
      const slug = ChannelModel.generateSlug(title);

      expect(slug).toBe('tech-talk-podcast-innovation-future');
      expect(slug).toMatch(/^[a-z0-9-]+$/);
    });

    it('should handle special characters', () => {
      const title = 'Podcast with Special Characters! @#$%';
      const slug = ChannelModel.generateSlug(title);

      expect(slug).toBe('podcast-with-special-characters');
      expect(slug).not.toMatch(/[^a-z0-9-]/);
    });

    it('should handle empty or whitespace-only titles', () => {
      expect(ChannelModel.generateSlug('')).toBe('untitled');
      expect(ChannelModel.generateSlug('   ')).toBe('untitled');
    });

    it('should truncate very long titles', () => {
      const longTitle = 'A'.repeat(100);
      const slug = ChannelModel.generateSlug(longTitle);

      expect(slug.length).toBeLessThanOrEqual(50);
    });

    it('should handle non-English characters', () => {
      const title = '科技播客 Technology Podcast';
      const slug = ChannelModel.generateSlug(title);

      expect(slug).toBe('technology-podcast');
    });
  });

  describe('calculatePopularityScore', () => {
    it('should calculate popularity score based on metrics', () => {
      const metrics = {
        subscriberCount: 1000,
        episodeCount: 50,
        avgListenTime: 1800, // 30 minutes
        recentActivity: 0.8, // 80% recent activity
      };

      const score = ChannelModel.calculatePopularityScore(metrics);

      expect(typeof score).toBe('number');
      expect(score).toBeGreaterThan(0);
    });

    it('should handle zero metrics', () => {
      const metrics = {
        subscriberCount: 0,
        episodeCount: 0,
        avgListenTime: 0,
        recentActivity: 0,
      };

      const score = ChannelModel.calculatePopularityScore(metrics);

      expect(score).toBe(0);
    });

    it('should weight subscriber count heavily', () => {
      const highSubscribers = {
        subscriberCount: 10000,
        episodeCount: 10,
        avgListenTime: 600,
        recentActivity: 0.5,
      };

      const lowSubscribers = {
        subscriberCount: 100,
        episodeCount: 100,
        avgListenTime: 3600,
        recentActivity: 1.0,
      };

      const highScore = ChannelModel.calculatePopularityScore(highSubscribers);
      const lowScore = ChannelModel.calculatePopularityScore(lowSubscribers);

      expect(highScore).toBeGreaterThan(lowScore);
    });
  });
});