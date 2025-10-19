import { describe, it, expect } from '@jest/globals';
import {
  validateFavoriteData,
  FavoriteSchema,
} from '../../../src/models/favorite';

describe('Favorite Model Unit Tests', () => {
  describe('validateFavoriteData', () => {
    it('should validate correct favorite data', () => {
      const validData = {
        userId: 'user-123',
        episodeId: 'episode-456',
      };

      const result = validateFavoriteData(validData);
      expect(result).toEqual(validData);
    });

    it('should throw error for missing userId', () => {
      const invalidData = {
        episodeId: 'episode-456',
      };

      expect(() => validateFavoriteData(invalidData)).toThrow();
    });

    it('should throw error for missing episodeId', () => {
      const invalidData = {
        userId: 'user-123',
      };

      expect(() => validateFavoriteData(invalidData)).toThrow();
    });

    it('should throw error for invalid userId format', () => {
      const invalidData = {
        userId: '', // Empty string
        episodeId: 'episode-456',
      };

      expect(() => validateFavoriteData(invalidData)).toThrow();
    });

    it('should throw error for invalid episodeId format', () => {
      const invalidData = {
        userId: 'user-123',
        episodeId: '', // Empty string
      };

      expect(() => validateFavoriteData(invalidData)).toThrow();
    });

    it('should throw error for non-string userId', () => {
      const invalidData = {
        userId: 123, // Should be string
        episodeId: 'episode-456',
      };

      expect(() => validateFavoriteData(invalidData)).toThrow();
    });

    it('should throw error for non-string episodeId', () => {
      const invalidData = {
        userId: 'user-123',
        episodeId: 456, // Should be string
      };

      expect(() => validateFavoriteData(invalidData)).toThrow();
    });

    it('should handle extra properties by ignoring them', () => {
      const dataWithExtra = {
        userId: 'user-123',
        episodeId: 'episode-456',
        extraField: 'should be ignored',
        anotherField: 123,
      };

      const result = validateFavoriteData(dataWithExtra);
      expect(result).not.toHaveProperty('extraField');
      expect(result).not.toHaveProperty('anotherField');
      expect(result).toEqual({
        userId: 'user-123',
        episodeId: 'episode-456',
      });
    });
  });

  describe('FavoriteSchema', () => {
    it('should parse valid favorite data', () => {
      const validData = {
        userId: 'user-123',
        episodeId: 'episode-456',
      };

      const result = FavoriteSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should fail for missing required fields', () => {
      const invalidData = {
        userId: 'user-123',
        // Missing episodeId
      };

      expect(() => FavoriteSchema.parse(invalidData)).toThrow();
    });

    it('should fail for invalid data types', () => {
      const invalidData = {
        userId: 123, // Should be string
        episodeId: 'episode-456',
      };

      expect(() => FavoriteSchema.parse(invalidData)).toThrow();
    });

    it('should strip unknown properties', () => {
      const dataWithUnknown = {
        userId: 'user-123',
        episodeId: 'episode-456',
        unknownField: 'value',
      };

      const result = FavoriteSchema.parse(dataWithUnknown);
      expect(result).not.toHaveProperty('unknownField');
      expect(result).toEqual({
        userId: 'user-123',
        episodeId: 'episode-456',
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle null values appropriately', () => {
      const dataWithNull = {
        userId: null,
        episodeId: 'episode-456',
      };

      expect(() => validateFavoriteData(dataWithNull)).toThrow();
    });

    it('should handle undefined values appropriately', () => {
      const dataWithUndefined = {
        userId: 'user-123',
        episodeId: undefined,
      };

      expect(() => validateFavoriteData(dataWithUndefined)).toThrow();
    });

    it('should validate userId with special characters', () => {
      const dataWithSpecialChars = {
        userId: 'user-123-@#$%',
        episodeId: 'episode-456',
      };

      const result = validateFavoriteData(dataWithSpecialChars);
      expect(result.userId).toBe('user-123-@#$%');
    });

    it('should validate episodeId with special characters', () => {
      const dataWithSpecialChars = {
        userId: 'user-123',
        episodeId: 'episode-456-@#$%',
      };

      const result = validateFavoriteData(dataWithSpecialChars);
      expect(result.episodeId).toBe('episode-456-@#$%');
    });

    it('should validate very long userId', () => {
      const dataWithLongUserId = {
        userId: 'a'.repeat(256), // Very long userId
        episodeId: 'episode-456',
      };

      const result = validateFavoriteData(dataWithLongUserId);
      expect(result.userId).toBe('a'.repeat(256));
    });

    it('should validate very long episodeId', () => {
      const dataWithLongEpisodeId = {
        userId: 'user-123',
        episodeId: 'b'.repeat(256), // Very long episodeId
      };

      const result = validateFavoriteData(dataWithLongEpisodeId);
      expect(result.episodeId).toBe('b'.repeat(256));
    });

    it('should handle whitespace-only strings', () => {
      const dataWithWhitespace = {
        userId: '   ', // Whitespace only
        episodeId: 'episode-456',
      };

      expect(() => validateFavoriteData(dataWithWhitespace)).toThrow();
    });

    it('should handle empty object', () => {
      const emptyData = {};

      expect(() => validateFavoriteData(emptyData)).toThrow();
    });
  });

  describe('Type Safety', () => {
    it('should maintain type safety for favorite data', () => {
      const validData = {
        userId: 'user-123',
        episodeId: 'episode-456',
      };

      const result = validateFavoriteData(validData);
      
      // TypeScript should infer correct types
      expect(typeof result.userId).toBe('string');
      expect(typeof result.episodeId).toBe('string');
    });

    it('should ensure immutability of input data', () => {
      const originalData = {
        userId: 'user-123',
        episodeId: 'episode-456',
        extraField: 'extra',
      };

      const result = validateFavoriteData(originalData);
      
      // Original data should not be modified
      expect(originalData).toHaveProperty('extraField');
      expect(result).not.toHaveProperty('extraField');
    });
  });

  describe('Schema Validation Errors', () => {
    it('should provide meaningful error messages for missing userId', () => {
      const invalidData = {
        episodeId: 'episode-456',
      };

      try {
        validateFavoriteData(invalidData);
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.message).toContain('userId');
      }
    });

    it('should provide meaningful error messages for missing episodeId', () => {
      const invalidData = {
        userId: 'user-123',
      };

      try {
        validateFavoriteData(invalidData);
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.message).toContain('episodeId');
      }
    });

    it('should provide meaningful error messages for invalid types', () => {
      const invalidData = {
        userId: 123,
        episodeId: 'episode-456',
      };

      try {
        validateFavoriteData(invalidData);
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.message).toContain('string');
      }
    });
  });

  describe('Performance', () => {
    it('should validate data efficiently for large datasets', () => {
      const startTime = Date.now();
      
      // Validate 1000 favorite objects
      for (let i = 0; i < 1000; i++) {
        validateFavoriteData({
          userId: `user-${i}`,
          episodeId: `episode-${i}`,
        });
      }
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Should complete within reasonable time (less than 1 second)
      expect(duration).toBeLessThan(1000);
    });
  });
});