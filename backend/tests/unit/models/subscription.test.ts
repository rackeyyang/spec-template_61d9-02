import { describe, it, expect } from '@jest/globals';
import {
  validateSubscriptionData,
  validateUpdateSubscriptionData,
  SubscriptionSchema,
  UpdateSubscriptionSchema,
} from '../../../src/models/subscription';

describe('Subscription Model Unit Tests', () => {
  describe('validateSubscriptionData', () => {
    it('should validate correct subscription data', () => {
      const validData = {
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: true,
      };

      const result = validateSubscriptionData(validData);
      expect(result).toEqual(validData);
    });

    it('should set default notifications to true', () => {
      const dataWithoutNotifications = {
        userId: 'user-123',
        channelId: 'channel-456',
      };

      const result = validateSubscriptionData(dataWithoutNotifications);
      expect(result.notifications).toBe(true);
    });

    it('should throw error for missing userId', () => {
      const invalidData = {
        channelId: 'channel-456',
        notifications: true,
      };

      expect(() => validateSubscriptionData(invalidData)).toThrow();
    });

    it('should throw error for missing channelId', () => {
      const invalidData = {
        userId: 'user-123',
        notifications: true,
      };

      expect(() => validateSubscriptionData(invalidData)).toThrow();
    });

    it('should throw error for invalid userId format', () => {
      const invalidData = {
        userId: '', // Empty string
        channelId: 'channel-456',
        notifications: true,
      };

      expect(() => validateSubscriptionData(invalidData)).toThrow();
    });

    it('should throw error for invalid channelId format', () => {
      const invalidData = {
        userId: 'user-123',
        channelId: '', // Empty string
        notifications: true,
      };

      expect(() => validateSubscriptionData(invalidData)).toThrow();
    });

    it('should throw error for invalid notifications type', () => {
      const invalidData = {
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: 'yes', // Should be boolean
      };

      expect(() => validateSubscriptionData(invalidData)).toThrow();
    });

    it('should handle extra properties by ignoring them', () => {
      const dataWithExtra = {
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: true,
        extraField: 'should be ignored',
      };

      const result = validateSubscriptionData(dataWithExtra);
      expect(result).not.toHaveProperty('extraField');
      expect(result).toEqual({
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: true,
      });
    });
  });

  describe('validateUpdateSubscriptionData', () => {
    it('should validate correct update data', () => {
      const validUpdateData = {
        notifications: false,
      };

      const result = validateUpdateSubscriptionData(validUpdateData);
      expect(result).toEqual(validUpdateData);
    });

    it('should allow empty update data', () => {
      const emptyData = {};

      const result = validateUpdateSubscriptionData(emptyData);
      expect(result).toEqual({});
    });

    it('should throw error for invalid notifications type', () => {
      const invalidData = {
        notifications: 'no', // Should be boolean
      };

      expect(() => validateUpdateSubscriptionData(invalidData)).toThrow();
    });

    it('should ignore non-updatable fields', () => {
      const dataWithNonUpdatable = {
        notifications: false,
        userId: 'new-user-id', // Should be ignored
        channelId: 'new-channel-id', // Should be ignored
        id: 'new-id', // Should be ignored
      };

      const result = validateUpdateSubscriptionData(dataWithNonUpdatable);
      expect(result).toEqual({
        notifications: false,
      });
      expect(result).not.toHaveProperty('userId');
      expect(result).not.toHaveProperty('channelId');
      expect(result).not.toHaveProperty('id');
    });
  });

  describe('SubscriptionSchema', () => {
    it('should parse valid subscription data', () => {
      const validData = {
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: true,
      };

      const result = SubscriptionSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should fail for invalid data', () => {
      const invalidData = {
        userId: 123, // Should be string
        channelId: 'channel-456',
        notifications: true,
      };

      expect(() => SubscriptionSchema.parse(invalidData)).toThrow();
    });

    it('should apply default value for notifications', () => {
      const dataWithoutNotifications = {
        userId: 'user-123',
        channelId: 'channel-456',
      };

      const result = SubscriptionSchema.parse(dataWithoutNotifications);
      expect(result.notifications).toBe(true);
    });
  });

  describe('UpdateSubscriptionSchema', () => {
    it('should parse valid update data', () => {
      const validUpdateData = {
        notifications: false,
      };

      const result = UpdateSubscriptionSchema.parse(validUpdateData);
      expect(result).toEqual(validUpdateData);
    });

    it('should allow partial updates', () => {
      const partialData = {};

      const result = UpdateSubscriptionSchema.parse(partialData);
      expect(result).toEqual({});
    });

    it('should fail for invalid notifications type', () => {
      const invalidData = {
        notifications: 'false', // Should be boolean
      };

      expect(() => UpdateSubscriptionSchema.parse(invalidData)).toThrow();
    });
  });

  describe('Edge Cases', () => {
    it('should handle null values appropriately', () => {
      const dataWithNull = {
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: null,
      };

      expect(() => validateSubscriptionData(dataWithNull)).toThrow();
    });

    it('should handle undefined values appropriately', () => {
      const dataWithUndefined = {
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: undefined,
      };

      const result = validateSubscriptionData(dataWithUndefined);
      expect(result.notifications).toBe(true); // Should use default
    });

    it('should validate userId length constraints', () => {
      const dataWithLongUserId = {
        userId: 'a'.repeat(256), // Very long userId
        channelId: 'channel-456',
        notifications: true,
      };

      // Assuming there might be length constraints in the future
      const result = validateSubscriptionData(dataWithLongUserId);
      expect(result.userId).toBe('a'.repeat(256));
    });

    it('should validate channelId length constraints', () => {
      const dataWithLongChannelId = {
        userId: 'user-123',
        channelId: 'b'.repeat(256), // Very long channelId
        notifications: true,
      };

      // Assuming there might be length constraints in the future
      const result = validateSubscriptionData(dataWithLongChannelId);
      expect(result.channelId).toBe('b'.repeat(256));
    });
  });

  describe('Type Safety', () => {
    it('should maintain type safety for subscription data', () => {
      const validData = {
        userId: 'user-123',
        channelId: 'channel-456',
        notifications: true,
      };

      const result = validateSubscriptionData(validData);
      
      // TypeScript should infer correct types
      expect(typeof result.userId).toBe('string');
      expect(typeof result.channelId).toBe('string');
      expect(typeof result.notifications).toBe('boolean');
    });

    it('should maintain type safety for update data', () => {
      const validUpdateData = {
        notifications: false,
      };

      const result = validateUpdateSubscriptionData(validUpdateData);
      
      // TypeScript should infer correct types
      expect(typeof result.notifications).toBe('boolean');
    });
  });
});