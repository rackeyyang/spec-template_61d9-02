import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { SubscriptionService } from '../../../src/services/subscription';
import { prisma } from '../../../src/config/database';

// Mock Prisma
jest.mock('../../../src/config/database', () => ({
  prisma: {
    subscription: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    podcastChannel: {
      findUnique: jest.fn(),
    },
  },
}));

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe('SubscriptionService Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createSubscription', () => {
    it('should create a new subscription successfully', async () => {
      const subscriptionData = {
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: true,
      };

      const mockChannel = {
        id: 'channel-456',
        title: 'Test Channel',
        isActive: true,
      };

      const mockSubscription = {
        id: 'sub-789',
        ...subscriptionData,
        subscribedAt: new Date(),
      };

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(mockChannel as any);
      mockPrisma.subscription.findFirst.mockResolvedValue(null);
      mockPrisma.subscription.create.mockResolvedValue(mockSubscription as any);

      const result = await SubscriptionService.createSubscription(subscriptionData);

      expect(mockPrisma.podcastChannel.findUnique).toHaveBeenCalledWith({
        where: { id: 'channel-456' },
      });
      expect(mockPrisma.subscription.findFirst).toHaveBeenCalledWith({
        where: {
          userId: 'user-123',
          channelId: 'channel-456',
        },
      });
      expect(mockPrisma.subscription.create).toHaveBeenCalledWith({
        data: subscriptionData,
      });
      expect(result).toEqual(mockSubscription);
    });

    it('should throw error if channel does not exist', async () => {
      const subscriptionData = {
        userId: 'user-123',
        channelId: 'non-existent-channel',
        notifications: true,
      };

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(null);

      await expect(
        SubscriptionService.createSubscription(subscriptionData)
      ).rejects.toThrow('Channel not found');

      expect(mockPrisma.subscription.create).not.toHaveBeenCalled();
    });

    it('should throw error if channel is inactive', async () => {
      const subscriptionData = {
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: true,
      };

      const mockInactiveChannel = {
        id: 'channel-456',
        title: 'Inactive Channel',
        isActive: false,
      };

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(mockInactiveChannel as any);

      await expect(
        SubscriptionService.createSubscription(subscriptionData)
      ).rejects.toThrow('Channel is not active');

      expect(mockPrisma.subscription.create).not.toHaveBeenCalled();
    });

    it('should throw error if subscription already exists', async () => {
      const subscriptionData = {
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: true,
      };

      const mockChannel = {
        id: 'channel-456',
        title: 'Test Channel',
        isActive: true,
      };

      const mockExistingSubscription = {
        id: 'existing-sub',
        userId: 'user-123',
        channelId: 'channel-456',
      };

      mockPrisma.podcastChannel.findUnique.mockResolvedValue(mockChannel as any);
      mockPrisma.subscription.findFirst.mockResolvedValue(mockExistingSubscription as any);

      await expect(
        SubscriptionService.createSubscription(subscriptionData)
      ).rejects.toThrow('User is already subscribed to this channel');

      expect(mockPrisma.subscription.create).not.toHaveBeenCalled();
    });
  });

  describe('getUserSubscriptions', () => {
    it('should return user subscriptions with pagination', async () => {
      const userId = 'user-123';
      const page = 1;
      const limit = 10;

      const mockSubscriptions = [
        {
          id: 'sub-1',
          userId,
          channelId: 'channel-1',
          subscribedAt: new Date(),
          notifications: true,
          channel: {
            id: 'channel-1',
            title: 'Channel 1',
            description: 'Description 1',
            imageUrl: 'image1.jpg',
            category: 'Technology',
          },
        },
      ];

      const mockTotal = 1;

      mockPrisma.subscription.findMany.mockResolvedValue(mockSubscriptions as any);
      mockPrisma.subscription.count.mockResolvedValue(mockTotal);

      const result = await SubscriptionService.getUserSubscriptions(userId, page, limit);

      expect(mockPrisma.subscription.findMany).toHaveBeenCalledWith({
        where: { userId },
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
        orderBy: { subscribedAt: 'desc' },
        skip: 0,
        take: 10,
      });

      expect(mockPrisma.subscription.count).toHaveBeenCalledWith({
        where: { userId },
      });

      expect(result).toEqual({
        subscriptions: mockSubscriptions,
        total: mockTotal,
        hasMore: false,
      });
    });

    it('should handle empty subscriptions list', async () => {
      const userId = 'user-123';

      mockPrisma.subscription.findMany.mockResolvedValue([]);
      mockPrisma.subscription.count.mockResolvedValue(0);

      const result = await SubscriptionService.getUserSubscriptions(userId);

      expect(result).toEqual({
        subscriptions: [],
        total: 0,
        hasMore: false,
      });
    });

    it('should calculate hasMore correctly', async () => {
      const userId = 'user-123';
      const page = 1;
      const limit = 5;

      mockPrisma.subscription.findMany.mockResolvedValue([]);
      mockPrisma.subscription.count.mockResolvedValue(10); // Total 10, showing 5

      const result = await SubscriptionService.getUserSubscriptions(userId, page, limit);

      expect(result.hasMore).toBe(true);
    });
  });

  describe('updateSubscription', () => {
    it('should update subscription successfully', async () => {
      const subscriptionId = 'sub-123';
      const userId = 'user-123';
      const updateData = { notifications: false };

      const mockExistingSubscription = {
        id: subscriptionId,
        userId,
        channelId: 'channel-456',
        notifications: true,
      };

      const mockUpdatedSubscription = {
        ...mockExistingSubscription,
        ...updateData,
      };

      mockPrisma.subscription.findUnique.mockResolvedValue(mockExistingSubscription as any);
      mockPrisma.subscription.update.mockResolvedValue(mockUpdatedSubscription as any);

      const result = await SubscriptionService.updateSubscription(
        subscriptionId,
        userId,
        updateData
      );

      expect(mockPrisma.subscription.findUnique).toHaveBeenCalledWith({
        where: { id: subscriptionId },
      });

      expect(mockPrisma.subscription.update).toHaveBeenCalledWith({
        where: { id: subscriptionId },
        data: updateData,
      });

      expect(result).toEqual(mockUpdatedSubscription);
    });

    it('should throw error if subscription not found', async () => {
      const subscriptionId = 'non-existent';
      const userId = 'user-123';
      const updateData = { notifications: false };

      mockPrisma.subscription.findUnique.mockResolvedValue(null);

      await expect(
        SubscriptionService.updateSubscription(subscriptionId, userId, updateData)
      ).rejects.toThrow('Subscription not found');

      expect(mockPrisma.subscription.update).not.toHaveBeenCalled();
    });

    it('should throw error if user does not own subscription', async () => {
      const subscriptionId = 'sub-123';
      const userId = 'user-123';
      const updateData = { notifications: false };

      const mockOtherUserSubscription = {
        id: subscriptionId,
        userId: 'other-user',
        channelId: 'channel-456',
        notifications: true,
      };

      mockPrisma.subscription.findUnique.mockResolvedValue(mockOtherUserSubscription as any);

      await expect(
        SubscriptionService.updateSubscription(subscriptionId, userId, updateData)
      ).rejects.toThrow('Access denied');

      expect(mockPrisma.subscription.update).not.toHaveBeenCalled();
    });
  });

  describe('deleteSubscription', () => {
    it('should delete subscription successfully', async () => {
      const subscriptionId = 'sub-123';
      const userId = 'user-123';

      const mockExistingSubscription = {
        id: subscriptionId,
        userId,
        channelId: 'channel-456',
      };

      mockPrisma.subscription.findUnique.mockResolvedValue(mockExistingSubscription as any);
      mockPrisma.subscription.delete.mockResolvedValue(mockExistingSubscription as any);

      await SubscriptionService.deleteSubscription(subscriptionId, userId);

      expect(mockPrisma.subscription.findUnique).toHaveBeenCalledWith({
        where: { id: subscriptionId },
      });

      expect(mockPrisma.subscription.delete).toHaveBeenCalledWith({
        where: { id: subscriptionId },
      });
    });

    it('should throw error if subscription not found', async () => {
      const subscriptionId = 'non-existent';
      const userId = 'user-123';

      mockPrisma.subscription.findUnique.mockResolvedValue(null);

      await expect(
        SubscriptionService.deleteSubscription(subscriptionId, userId)
      ).rejects.toThrow('Subscription not found');

      expect(mockPrisma.subscription.delete).not.toHaveBeenCalled();
    });

    it('should throw error if user does not own subscription', async () => {
      const subscriptionId = 'sub-123';
      const userId = 'user-123';

      const mockOtherUserSubscription = {
        id: subscriptionId,
        userId: 'other-user',
        channelId: 'channel-456',
      };

      mockPrisma.subscription.findUnique.mockResolvedValue(mockOtherUserSubscription as any);

      await expect(
        SubscriptionService.deleteSubscription(subscriptionId, userId)
      ).rejects.toThrow('Access denied');

      expect(mockPrisma.subscription.delete).not.toHaveBeenCalled();
    });
  });

  describe('getSubscriptionByUserAndChannel', () => {
    it('should return subscription if exists', async () => {
      const userId = 'user-123';
      const channelId = 'channel-456';

      const mockSubscription = {
        id: 'sub-123',
        userId,
        channelId,
        notifications: true,
      };

      mockPrisma.subscription.findFirst.mockResolvedValue(mockSubscription as any);

      const result = await SubscriptionService.getSubscriptionByUserAndChannel(
        userId,
        channelId
      );

      expect(mockPrisma.subscription.findFirst).toHaveBeenCalledWith({
        where: { userId, channelId },
      });

      expect(result).toEqual(mockSubscription);
    });

    it('should return null if subscription does not exist', async () => {
      const userId = 'user-123';
      const channelId = 'channel-456';

      mockPrisma.subscription.findFirst.mockResolvedValue(null);

      const result = await SubscriptionService.getSubscriptionByUserAndChannel(
        userId,
        channelId
      );

      expect(result).toBeNull();
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      const subscriptionData = {
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: true,
      };

      mockPrisma.podcastChannel.findUnique.mockRejectedValue(new Error('Database error'));

      await expect(
        SubscriptionService.createSubscription(subscriptionData)
      ).rejects.toThrow('Database error');
    });

    it('should handle validation errors', async () => {
      const invalidData = {
        userId: '', // Invalid
        channelId: 'channel-456',
        notifications: true,
      };

      // This should be caught by the validation layer before reaching the service
      // But we test the service behavior if invalid data somehow gets through
      await expect(
        SubscriptionService.createSubscription(invalidData)
      ).rejects.toThrow();
    });
  });
});