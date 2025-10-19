import { ProfileService } from '../../../src/services/profile';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

// Mock Prisma Client
jest.mock('@prisma/client');
const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  subscription: {
    findMany: jest.fn(),
    count: jest.fn(),
  },
  favorite: {
    findMany: jest.fn(),
    count: jest.fn(),
  },
  listenHistory: {
    findMany: jest.fn(),
    count: jest.fn(),
    aggregate: jest.fn(),
  },
  podcastChannel: {
    groupBy: jest.fn(),
  },
} as any;

// Mock bcrypt
jest.mock('bcrypt');
const mockBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

describe('ProfileService', () => {
  let profileService: ProfileService;

  beforeEach(() => {
    jest.clearAllMocks();
    profileService = new ProfileService(mockPrisma);
  });

  describe('getUserProfile', () => {
    const mockUser = {
      id: 'user-1',
      email: 'test@example.com',
      username: 'testuser',
      avatarUrl: 'https://example.com/avatar.jpg',
      emailVerified: true,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    };

    it('should return user profile with statistics', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.subscription.count.mockResolvedValue(5);
      mockPrisma.favorite.count.mockResolvedValue(10);
      mockPrisma.listenHistory.count.mockResolvedValue(25);
      mockPrisma.listenHistory.aggregate.mockResolvedValue({
        _sum: { progressSeconds: 18000 }, // 5 hours
      });

      const result = await profileService.getUserProfile('user-1');

      expect(result).toEqual({
        user: {
          id: 'user-1',
          email: 'test@example.com',
          username: 'testuser',
          avatarUrl: 'https://example.com/avatar.jpg',
          emailVerified: true,
          createdAt: mockUser.createdAt,
          updatedAt: mockUser.updatedAt,
        },
        statistics: {
          subscriptionsCount: 5,
          favoritesCount: 10,
          listenHistoryCount: 25,
          totalListenTime: 18000,
        },
      });

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-1' },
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
    });

    it('should throw error if user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(profileService.getUserProfile('non-existent')).rejects.toThrow(
        'User not found'
      );
    });

    it('should handle missing statistics gracefully', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.subscription.count.mockResolvedValue(0);
      mockPrisma.favorite.count.mockResolvedValue(0);
      mockPrisma.listenHistory.count.mockResolvedValue(0);
      mockPrisma.listenHistory.aggregate.mockResolvedValue({
        _sum: { progressSeconds: null },
      });

      const result = await profileService.getUserProfile('user-1');

      expect(result.statistics).toEqual({
        subscriptionsCount: 0,
        favoritesCount: 0,
        listenHistoryCount: 0,
        totalListenTime: 0,
      });
    });
  });

  describe('updateUserProfile', () => {
    const mockUser = {
      id: 'user-1',
      email: 'test@example.com',
      username: 'updateduser',
      avatarUrl: 'https://example.com/new-avatar.jpg',
      emailVerified: true,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-02'),
    };

    it('should update user profile successfully', async () => {
      const updateData = {
        username: 'updateduser',
        avatarUrl: 'https://example.com/new-avatar.jpg',
      };

      mockPrisma.user.findUnique.mockResolvedValue(null); // No existing user with same username
      mockPrisma.user.update.mockResolvedValue(mockUser);

      const result = await profileService.updateUserProfile('user-1', updateData);

      expect(result).toEqual({
        id: 'user-1',
        email: 'test@example.com',
        username: 'updateduser',
        avatarUrl: 'https://example.com/new-avatar.jpg',
        emailVerified: true,
        createdAt: mockUser.createdAt,
        updatedAt: mockUser.updatedAt,
      });

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: updateData,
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
    });

    it('should validate username uniqueness', async () => {
      const updateData = { username: 'existinguser' };

      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'other-user',
        username: 'existinguser',
      });

      await expect(
        profileService.updateUserProfile('user-1', updateData)
      ).rejects.toThrow('Username already exists');

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { username: 'existinguser' },
      });
    });

    it('should allow keeping same username for same user', async () => {
      const updateData = { username: 'sameuser' };

      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1', // Same user ID
        username: 'sameuser',
      });

      mockPrisma.user.update.mockResolvedValue({
        id: 'user-1',
        username: 'sameuser',
        email: 'test@example.com',
        avatarUrl: null,
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await profileService.updateUserProfile('user-1', updateData);

      expect(result.username).toBe('sameuser');
      expect(mockPrisma.user.update).toHaveBeenCalled();
    });

    it('should validate username length', async () => {
      const updateData = { username: 'ab' }; // Too short

      await expect(
        profileService.updateUserProfile('user-1', updateData)
      ).rejects.toThrow('Username must be between 3 and 30 characters');
    });

    it('should validate avatar URL format', async () => {
      const updateData = { avatarUrl: 'invalid-url' };

      await expect(
        profileService.updateUserProfile('user-1', updateData)
      ).rejects.toThrow('Invalid avatar URL');
    });

    it('should handle empty update data', async () => {
      mockPrisma.user.update.mockResolvedValue(mockUser);

      const result = await profileService.updateUserProfile('user-1', {});

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: {},
        select: expect.any(Object),
      });
    });
  });

  describe('getUserSubscriptions', () => {
    const mockSubscriptions = [
      {
        id: 'sub-1',
        subscribedAt: new Date('2024-01-01'),
        notificationEnabled: true,
        channel: {
          id: 'channel-1',
          name: 'Test Channel',
          description: 'Test description',
          imageUrl: 'https://example.com/channel.jpg',
          category: 'Technology',
          subscriberCount: 1000,
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
      },
    ];

    it('should return paginated user subscriptions', async () => {
      mockPrisma.subscription.findMany.mockResolvedValue(mockSubscriptions);
      mockPrisma.subscription.count.mockResolvedValue(1);

      const result = await profileService.getUserSubscriptions('user-1', 1, 10);

      expect(result).toEqual({
        subscriptions: mockSubscriptions,
        total: 1,
        page: 1,
        totalPages: 1,
      });

      expect(mockPrisma.subscription.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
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
        skip: 0,
        take: 10,
      });
    });

    it('should handle pagination correctly', async () => {
      mockPrisma.subscription.findMany.mockResolvedValue([]);
      mockPrisma.subscription.count.mockResolvedValue(25);

      const result = await profileService.getUserSubscriptions('user-1', 3, 10);

      expect(result.page).toBe(3);
      expect(result.totalPages).toBe(3);
      expect(mockPrisma.subscription.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 20, // (3-1) * 10
          take: 10,
        })
      );
    });
  });

  describe('getUserFavorites', () => {
    const mockFavorites = [
      {
        id: 'fav-1',
        favoritedAt: new Date('2024-01-01'),
        notes: 'Great episode',
        episode: {
          id: 'episode-1',
          title: 'Test Episode',
          description: 'Test description',
          audioUrl: 'https://example.com/audio.mp3',
          duration: 1800,
          publishedAt: new Date('2024-01-01'),
          channel: {
            id: 'channel-1',
            name: 'Test Channel',
            imageUrl: 'https://example.com/channel.jpg',
          },
        },
      },
    ];

    it('should return paginated user favorites', async () => {
      mockPrisma.favorite.findMany.mockResolvedValue(mockFavorites);
      mockPrisma.favorite.count.mockResolvedValue(1);

      const result = await profileService.getUserFavorites('user-1', 1, 10);

      expect(result).toEqual({
        favorites: mockFavorites,
        total: 1,
        page: 1,
        totalPages: 1,
      });

      expect(mockPrisma.favorite.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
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
        skip: 0,
        take: 10,
      });
    });
  });

  describe('deleteUserAccount', () => {
    it('should delete user account successfully', async () => {
      mockPrisma.user.delete.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
      });

      await profileService.deleteUserAccount('user-1');

      expect(mockPrisma.user.delete).toHaveBeenCalledWith({
        where: { id: 'user-1' },
      });
    });

    it('should handle user not found during deletion', async () => {
      mockPrisma.user.delete.mockRejectedValue(new Error('Record not found'));

      await expect(profileService.deleteUserAccount('non-existent')).rejects.toThrow(
        'Record not found'
      );
    });
  });

  describe('getListenHistoryStats', () => {
    it('should calculate listen history statistics', async () => {
      const mockHistoryData = [
        {
          progressSeconds: 1800,
          completed: true,
          episode: {
            duration: 1800,
            channel: { category: 'Technology' },
          },
        },
        {
          progressSeconds: 900,
          completed: false,
          episode: {
            duration: 1800,
            channel: { category: 'Technology' },
          },
        },
      ];

      mockPrisma.listenHistory.findMany.mockResolvedValue(mockHistoryData);
      mockPrisma.listenHistory.count.mockResolvedValue(2);
      mockPrisma.podcastChannel.groupBy.mockResolvedValue([
        { category: 'Technology', _count: { category: 2 } },
      ]);

      const result = await profileService.getListenHistoryStats('user-1');

      expect(result).toEqual({
        totalEpisodes: 2,
        completedEpisodes: 1,
        totalListenTime: 2700, // 1800 + 900
        averageProgress: 75, // (100 + 50) / 2
        streakDays: 0, // Would need more complex date logic
        favoriteCategory: 'Technology',
      });
    });

    it('should handle empty listen history', async () => {
      mockPrisma.listenHistory.findMany.mockResolvedValue([]);
      mockPrisma.listenHistory.count.mockResolvedValue(0);
      mockPrisma.podcastChannel.groupBy.mockResolvedValue([]);

      const result = await profileService.getListenHistoryStats('user-1');

      expect(result).toEqual({
        totalEpisodes: 0,
        completedEpisodes: 0,
        totalListenTime: 0,
        averageProgress: 0,
        streakDays: 0,
        favoriteCategory: 'Unknown',
      });
    });
  });
});