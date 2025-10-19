import { ChannelService } from '../../../src/services/channel';
import { NotFoundError, ValidationError } from '../../../src/middleware/error';

// Mock dependencies
jest.mock('../../../src/config/database');
jest.mock('../../../src/config/redis');

describe('ChannelService', () => {
  let channelService: ChannelService;
  let mockPrisma: any;

  beforeEach(() => {
    channelService = new ChannelService();
    
    // Mock Prisma client
    mockPrisma = {
      podcastChannel: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      episode: {
        findMany: jest.fn(),
        count: jest.fn(),
      },
      subscription: {
        findUnique: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
    };
    
    (channelService as any).prisma = mockPrisma;
    jest.clearAllMocks();
  });

  describe('getChannels', () => {
    it('should return paginated channels list', async () => {
      const mockChannels = [
        {
          id: '1',
          title: 'Tech Talk',
          description: 'Technology podcast',
          category: 'technology',
          subscriberCount: 1000,
          episodeCount: 50,
        },
        {
          id: '2',
          title: 'Business Insights',
          description: 'Business podcast',
          category: 'business',
          subscriberCount: 500,
          episodeCount: 25,
        },
      ];

      mockPrisma.podcastChannel.findMany.mockResolvedValue(mockChannels);
      mockPrisma.podcastChannel.count.mockResolvedValue(2);

      const result = await channelService.getChannels({
        page: 1,
        limit: 10,
      });

      expect(result.channels).toEqual(mockChannels);
      expect(result.pagination).toMatchObject({
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      });

      expect(mockPrisma.podcastChannel.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      });
    });

    it('should filter channels by category', async () => {
      const mockChannels = [
        {
          id: '1',
          title: 'Tech Talk',
          category: 'technology',
        },
      ];

      mockPrisma.podcastChannel.findMany.mockResolvedValue(mockChannels);
      mockPrisma.podcastChannel.count.mockResolvedValue(1);

      await channelService.getChannels({
        category: 'technology',
        page: 1,
        limit: 10,
      });

      expect(mockPrisma.podcastChannel.findMany).toHaveBeenCalledWith({
        where: {
          isActive: true,
          category: 'technology',
        },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      });
    });

    it('should search channels by title', async () => {
      const mockChannels = [
        {
          id: '1',
          title: 'Tech Talk',
          description: 'Technology podcast',
        },
      ];

      mockPrisma.podcastChannel.findMany.mockResolvedValue(mockChannels);
      mockPrisma.podcastChannel.count.mockResolvedValue(1);

      await channelService.getChannels({
        search: 'tech',
        page: 1,
        limit: 10,
      });

      expect(mockPrisma.podcastChannel.findMany).toHaveBeenCalledWith({
        where: {
          isActive: true,
          OR: [
            { title: { contains: 'tech', mode: 'insensitive' } },
            { description: { contains: 'tech', mode: 'insensitive' } },
            { authorName: { contains: 'tech', mode: 'insensitive' } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      });
    });

    it('should sort channels by subscriber count', async () => {
      const mockChannels = [];
      mockPrisma.podcastChannel.findMany.mockResolvedValue(mockChannels);
      mockPrisma.podcastChannel.count.mockResolvedValue(0);

      await channelService.getChannels({
        sort: 'subscribers',
        order: 'desc',
        page: 1,
        limit: 10,
      });

      expect(mockPrisma.podcastChannel.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        orderBy: { subscriberCount: 'desc' },
        skip: 0,
        take: 10,
      });
    });

    it('should handle database errors', async () => {
      mockPrisma.podcastChannel.findMany.mockRejectedValue(new Error('Database error'));

      await expect(channelService.getChannels({ page: 1, limit: 10 })).rejects.toThrow('Database error');
    });
  });

  describe('getChannelById', () => {
    it('should return channel with episodes', async () => {
      const mockChannel = {
        id: '1',
        title: 'Tech Talk',
        description: 'Technology podcast',
        subscriberCount: 1000,
        episodeCount: 50,
      };

      const mockEpisodes = [
        {
          id: 'ep1',
          title: 'Episode 1',
          duration: 1800,
          publishedAt: new Date(),
        },
      ];

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(mockChannel);
      mockPrisma.episode.findMany.mockResolvedValue(mockEpisodes);
      mockPrisma.episode.count.mockResolvedValue(1);

      const result = await channelService.getChannelById('1');

      expect(result.channel).toEqual(mockChannel);
      expect(result.episodes).toEqual(mockEpisodes);
      expect(result.episodePagination).toMatchObject({
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
      });

      expect(mockPrisma.podcastChannel.findUnique).toHaveBeenCalledWith({
        where: { id: '1', isActive: true },
      });
    });

    it('should include subscription status for authenticated user', async () => {
      const mockChannel = {
        id: '1',
        title: 'Tech Talk',
      };

      const mockSubscription = {
        id: 'sub1',
        userId: 'user1',
        channelId: '1',
      };

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(mockChannel);
      mockPrisma.episode.findMany.mockResolvedValue([]);
      mockPrisma.episode.count.mockResolvedValue(0);
      mockPrisma.subscription.findUnique.mockResolvedValue(mockSubscription);

      const result = await channelService.getChannelById('1', 'user1');

      expect(result.isSubscribed).toBe(true);
      expect(mockPrisma.subscription.findUnique).toHaveBeenCalledWith({
        where: {
          userId_channelId: {
            userId: 'user1',
            channelId: '1',
          },
        },
      });
    });

    it('should return isSubscribed false when not subscribed', async () => {
      const mockChannel = {
        id: '1',
        title: 'Tech Talk',
      };

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(mockChannel);
      mockPrisma.episode.findMany.mockResolvedValue([]);
      mockPrisma.episode.count.mockResolvedValue(0);
      mockPrisma.subscription.findUnique.mockResolvedValue(null);

      const result = await channelService.getChannelById('1', 'user1');

      expect(result.isSubscribed).toBe(false);
    });

    it('should throw NotFoundError for non-existent channel', async () => {
      mockPrisma.podcastChannel.findUnique.mockResolvedValue(null);

      await expect(channelService.getChannelById('non-existent')).rejects.toThrow(NotFoundError);
    });

    it('should support episode pagination', async () => {
      const mockChannel = { id: '1', title: 'Tech Talk' };
      const mockEpisodes = [];

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(mockChannel);
      mockPrisma.episode.findMany.mockResolvedValue(mockEpisodes);
      mockPrisma.episode.count.mockResolvedValue(0);

      await channelService.getChannelById('1', undefined, { page: 2, limit: 5 });

      expect(mockPrisma.episode.findMany).toHaveBeenCalledWith({
        where: { channelId: '1' },
        orderBy: { publishedAt: 'desc' },
        skip: 5, // (page - 1) * limit
        take: 5,
      });
    });
  });

  describe('subscribeToChannel', () => {
    it('should create subscription for user', async () => {
      const mockChannel = {
        id: '1',
        title: 'Tech Talk',
        subscriberCount: 1000,
      };

      const mockSubscription = {
        id: 'sub1',
        userId: 'user1',
        channelId: '1',
        createdAt: new Date(),
      };

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(mockChannel);
      mockPrisma.subscription.findUnique.mockResolvedValue(null); // Not already subscribed
      mockPrisma.subscription.create.mockResolvedValue(mockSubscription);
      mockPrisma.podcastChannel.update.mockResolvedValue({
        ...mockChannel,
        subscriberCount: 1001,
      });

      const result = await channelService.subscribeToChannel('1', 'user1');

      expect(result.subscription).toEqual(mockSubscription);
      expect(mockPrisma.subscription.create).toHaveBeenCalledWith({
        data: {
          userId: 'user1',
          channelId: '1',
        },
      });

      expect(mockPrisma.podcastChannel.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: { subscriberCount: { increment: 1 } },
      });
    });

    it('should throw error if already subscribed', async () => {
      const mockChannel = { id: '1', title: 'Tech Talk' };
      const existingSubscription = { id: 'sub1', userId: 'user1', channelId: '1' };

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(mockChannel);
      mockPrisma.subscription.findUnique.mockResolvedValue(existingSubscription);

      await expect(channelService.subscribeToChannel('1', 'user1')).rejects.toThrow(ValidationError);
    });

    it('should throw NotFoundError for non-existent channel', async () => {
      mockPrisma.podcastChannel.findUnique.mockResolvedValue(null);

      await expect(channelService.subscribeToChannel('non-existent', 'user1')).rejects.toThrow(NotFoundError);
    });
  });

  describe('unsubscribeFromChannel', () => {
    it('should remove subscription for user', async () => {
      const mockChannel = {
        id: '1',
        title: 'Tech Talk',
        subscriberCount: 1001,
      };

      const existingSubscription = {
        id: 'sub1',
        userId: 'user1',
        channelId: '1',
      };

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(mockChannel);
      mockPrisma.subscription.findUnique.mockResolvedValue(existingSubscription);
      mockPrisma.subscription.delete.mockResolvedValue(existingSubscription);
      mockPrisma.podcastChannel.update.mockResolvedValue({
        ...mockChannel,
        subscriberCount: 1000,
      });

      await channelService.unsubscribeFromChannel('1', 'user1');

      expect(mockPrisma.subscription.delete).toHaveBeenCalledWith({
        where: {
          userId_channelId: {
            userId: 'user1',
            channelId: '1',
          },
        },
      });

      expect(mockPrisma.podcastChannel.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: { subscriberCount: { decrement: 1 } },
      });
    });

    it('should throw error if not subscribed', async () => {
      const mockChannel = { id: '1', title: 'Tech Talk' };

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(mockChannel);
      mockPrisma.subscription.findUnique.mockResolvedValue(null);

      await expect(channelService.unsubscribeFromChannel('1', 'user1')).rejects.toThrow(ValidationError);
    });
  });

  describe('getPopularChannels', () => {
    it('should return channels sorted by popularity', async () => {
      const mockChannels = [
        {
          id: '1',
          title: 'Popular Channel',
          subscriberCount: 10000,
        },
        {
          id: '2',
          title: 'Less Popular Channel',
          subscriberCount: 1000,
        },
      ];

      mockPrisma.podcastChannel.findMany.mockResolvedValue(mockChannels);

      const result = await channelService.getPopularChannels(10);

      expect(result).toEqual(mockChannels);
      expect(mockPrisma.podcastChannel.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        orderBy: { subscriberCount: 'desc' },
        take: 10,
      });
    });

    it('should limit results to specified count', async () => {
      mockPrisma.podcastChannel.findMany.mockResolvedValue([]);

      await channelService.getPopularChannels(5);

      expect(mockPrisma.podcastChannel.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        orderBy: { subscriberCount: 'desc' },
        take: 5,
      });
    });
  });

  describe('getChannelsByCategory', () => {
    it('should return channels filtered by category', async () => {
      const mockChannels = [
        {
          id: '1',
          title: 'Tech Channel',
          category: 'technology',
        },
      ];

      mockPrisma.podcastChannel.findMany.mockResolvedValue(mockChannels);

      const result = await channelService.getChannelsByCategory('technology', 10);

      expect(result).toEqual(mockChannels);
      expect(mockPrisma.podcastChannel.findMany).toHaveBeenCalledWith({
        where: {
          isActive: true,
          category: 'technology',
        },
        orderBy: { subscriberCount: 'desc' },
        take: 10,
      });
    });
  });
});