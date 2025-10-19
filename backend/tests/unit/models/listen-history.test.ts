import {
  validateListenHistoryData,
  sanitizeListenHistory,
  calculateProgress,
  isEpisodeCompleted,
  formatListenTime,
  getListenStreak,
} from '../../../src/models/listen-history';

describe('ListenHistory Model', () => {
  describe('validateListenHistoryData', () => {
    it('should validate valid listen history data', () => {
      const validData = {
        episodeId: 'episode-123',
        progressSeconds: 900,
        completed: false,
      };

      expect(() => validateListenHistoryData(validData)).not.toThrow();
    });

    it('should require episodeId', () => {
      const invalidData = {
        progressSeconds: 900,
        completed: false,
      };

      expect(() => validateListenHistoryData(invalidData as any)).toThrow(
        'Episode ID is required'
      );
    });

    it('should validate episodeId format', () => {
      const invalidData = {
        episodeId: '',
        progressSeconds: 900,
        completed: false,
      };

      expect(() => validateListenHistoryData(invalidData)).toThrow(
        'Episode ID must be a non-empty string'
      );
    });

    it('should require progressSeconds', () => {
      const invalidData = {
        episodeId: 'episode-123',
        completed: false,
      };

      expect(() => validateListenHistoryData(invalidData as any)).toThrow(
        'Progress seconds is required'
      );
    });

    it('should validate progressSeconds is non-negative', () => {
      const invalidData = {
        episodeId: 'episode-123',
        progressSeconds: -100,
        completed: false,
      };

      expect(() => validateListenHistoryData(invalidData)).toThrow(
        'Progress seconds must be non-negative'
      );
    });

    it('should validate progressSeconds is a number', () => {
      const invalidData = {
        episodeId: 'episode-123',
        progressSeconds: 'invalid',
        completed: false,
      };

      expect(() => validateListenHistoryData(invalidData as any)).toThrow(
        'Progress seconds must be a number'
      );
    });

    it('should validate completed is boolean', () => {
      const invalidData = {
        episodeId: 'episode-123',
        progressSeconds: 900,
        completed: 'true',
      };

      expect(() => validateListenHistoryData(invalidData as any)).toThrow(
        'Completed must be a boolean'
      );
    });

    it('should allow optional completed field', () => {
      const validData = {
        episodeId: 'episode-123',
        progressSeconds: 900,
      };

      expect(() => validateListenHistoryData(validData)).not.toThrow();
    });

    it('should validate progressSeconds does not exceed reasonable limits', () => {
      const invalidData = {
        episodeId: 'episode-123',
        progressSeconds: 86400 * 7, // 7 days in seconds (unreasonable for a podcast)
        completed: false,
      };

      expect(() => validateListenHistoryData(invalidData)).toThrow(
        'Progress seconds exceeds maximum allowed duration'
      );
    });
  });

  describe('sanitizeListenHistory', () => {
    it('should sanitize and return clean listen history data', () => {
      const rawData = {
        id: 'history-123',
        userId: 'user-123',
        episodeId: 'episode-123',
        progressSeconds: 900,
        completed: false,
        lastListenedAt: new Date('2024-01-15T10:30:00Z'),
        listenCount: 3,
        createdAt: new Date('2024-01-01T00:00:00Z'),
        updatedAt: new Date('2024-01-15T10:30:00Z'),
        episode: {
          id: 'episode-123',
          title: 'Test Episode',
          duration: 1800,
          channel: {
            id: 'channel-123',
            name: 'Test Channel',
          },
        },
      };

      const sanitized = sanitizeListenHistory(rawData);

      expect(sanitized).toEqual({
        id: 'history-123',
        userId: 'user-123',
        episodeId: 'episode-123',
        progressSeconds: 900,
        completed: false,
        lastListenedAt: new Date('2024-01-15T10:30:00Z'),
        listenCount: 3,
        createdAt: new Date('2024-01-01T00:00:00Z'),
        updatedAt: new Date('2024-01-15T10:30:00Z'),
        episode: {
          id: 'episode-123',
          title: 'Test Episode',
          duration: 1800,
          channel: {
            id: 'channel-123',
            name: 'Test Channel',
          },
        },
      });
    });

    it('should handle missing optional fields', () => {
      const rawData = {
        id: 'history-123',
        userId: 'user-123',
        episodeId: 'episode-123',
        progressSeconds: 900,
        completed: false,
        lastListenedAt: new Date('2024-01-15T10:30:00Z'),
        listenCount: 1,
        createdAt: new Date('2024-01-01T00:00:00Z'),
        updatedAt: new Date('2024-01-15T10:30:00Z'),
      };

      const sanitized = sanitizeListenHistory(rawData);

      expect(sanitized).toEqual(rawData);
    });

    it('should handle null values gracefully', () => {
      const rawData = {
        id: 'history-123',
        userId: 'user-123',
        episodeId: 'episode-123',
        progressSeconds: 0,
        completed: false,
        lastListenedAt: new Date('2024-01-15T10:30:00Z'),
        listenCount: 0,
        createdAt: new Date('2024-01-01T00:00:00Z'),
        updatedAt: new Date('2024-01-15T10:30:00Z'),
        episode: null,
      };

      const sanitized = sanitizeListenHistory(rawData);

      expect(sanitized.episode).toBeNull();
      expect(sanitized.progressSeconds).toBe(0);
      expect(sanitized.listenCount).toBe(0);
    });
  });

  describe('calculateProgress', () => {
    it('should calculate progress percentage correctly', () => {
      expect(calculateProgress(900, 1800)).toBe(50); // 50%
      expect(calculateProgress(1800, 1800)).toBe(100); // 100%
      expect(calculateProgress(0, 1800)).toBe(0); // 0%
    });

    it('should handle edge cases', () => {
      expect(calculateProgress(0, 0)).toBe(0); // Both zero
      expect(calculateProgress(100, 0)).toBe(0); // Zero duration
      expect(calculateProgress(1900, 1800)).toBe(100); // Progress exceeds duration (capped at 100%)
    });

    it('should round to 2 decimal places', () => {
      expect(calculateProgress(333, 1000)).toBe(33.3); // 33.3%
      expect(calculateProgress(666, 1000)).toBe(66.6); // 66.6%
      expect(calculateProgress(1, 3)).toBe(33.33); // 33.33%
    });

    it('should handle negative values', () => {
      expect(calculateProgress(-100, 1800)).toBe(0); // Negative progress
      expect(calculateProgress(900, -1800)).toBe(0); // Negative duration
    });
  });

  describe('isEpisodeCompleted', () => {
    it('should determine completion based on progress threshold', () => {
      // 95% threshold by default
      expect(isEpisodeCompleted(1710, 1800)).toBe(true); // 95%
      expect(isEpisodeCompleted(1800, 1800)).toBe(true); // 100%
      expect(isEpisodeCompleted(1700, 1800)).toBe(false); // 94.4%
      expect(isEpisodeCompleted(900, 1800)).toBe(false); // 50%
    });

    it('should allow custom completion threshold', () => {
      expect(isEpisodeCompleted(1440, 1800, 0.8)).toBe(true); // 80% with 80% threshold
      expect(isEpisodeCompleted(1400, 1800, 0.8)).toBe(false); // 77.8% with 80% threshold
    });

    it('should handle edge cases', () => {
      expect(isEpisodeCompleted(0, 1800)).toBe(false); // No progress
      expect(isEpisodeCompleted(1800, 0)).toBe(false); // Zero duration
      expect(isEpisodeCompleted(0, 0)).toBe(false); // Both zero
    });

    it('should handle progress exceeding duration', () => {
      expect(isEpisodeCompleted(2000, 1800)).toBe(true); // Progress > duration
    });
  });

  describe('formatListenTime', () => {
    it('should format seconds to human readable time', () => {
      expect(formatListenTime(0)).toBe('0m');
      expect(formatListenTime(30)).toBe('0m');
      expect(formatListenTime(60)).toBe('1m');
      expect(formatListenTime(90)).toBe('1m');
      expect(formatListenTime(3600)).toBe('1h 0m');
      expect(formatListenTime(3660)).toBe('1h 1m');
      expect(formatListenTime(7200)).toBe('2h 0m');
      expect(formatListenTime(7320)).toBe('2h 2m');
    });

    it('should handle large durations', () => {
      expect(formatListenTime(86400)).toBe('24h 0m'); // 1 day
      expect(formatListenTime(90000)).toBe('25h 0m'); // More than 1 day
    });

    it('should handle negative values', () => {
      expect(formatListenTime(-100)).toBe('0m');
    });

    it('should round minutes correctly', () => {
      expect(formatListenTime(119)).toBe('1m'); // 1m 59s -> 1m
      expect(formatListenTime(120)).toBe('2m'); // 2m 0s -> 2m
    });
  });

  describe('getListenStreak', () => {
    it('should calculate consecutive listening days', () => {
      const historyEntries = [
        { lastListenedAt: new Date('2024-01-15') },
        { lastListenedAt: new Date('2024-01-14') },
        { lastListenedAt: new Date('2024-01-13') },
        { lastListenedAt: new Date('2024-01-11') }, // Gap here
        { lastListenedAt: new Date('2024-01-10') },
      ];

      // Assuming today is 2024-01-16
      const mockToday = new Date('2024-01-16');
      expect(getListenStreak(historyEntries, mockToday)).toBe(3); // 13th, 14th, 15th
    });

    it('should handle empty history', () => {
      expect(getListenStreak([], new Date())).toBe(0);
    });

    it('should handle single day history', () => {
      const historyEntries = [
        { lastListenedAt: new Date('2024-01-15') },
      ];

      const mockToday = new Date('2024-01-16');
      expect(getListenStreak(historyEntries, mockToday)).toBe(1);
    });

    it('should handle non-consecutive days', () => {
      const historyEntries = [
        { lastListenedAt: new Date('2024-01-15') },
        { lastListenedAt: new Date('2024-01-13') }, // Gap
        { lastListenedAt: new Date('2024-01-12') },
      ];

      const mockToday = new Date('2024-01-16');
      expect(getListenStreak(historyEntries, mockToday)).toBe(1); // Only 15th
    });

    it('should handle same day multiple listens', () => {
      const historyEntries = [
        { lastListenedAt: new Date('2024-01-15T10:00:00Z') },
        { lastListenedAt: new Date('2024-01-15T15:00:00Z') },
        { lastListenedAt: new Date('2024-01-14T12:00:00Z') },
      ];

      const mockToday = new Date('2024-01-16');
      expect(getListenStreak(historyEntries, mockToday)).toBe(2); // 14th and 15th
    });

    it('should not count future dates', () => {
      const historyEntries = [
        { lastListenedAt: new Date('2024-01-17') }, // Future date
        { lastListenedAt: new Date('2024-01-15') },
        { lastListenedAt: new Date('2024-01-14') },
      ];

      const mockToday = new Date('2024-01-16');
      expect(getListenStreak(historyEntries, mockToday)).toBe(2); // Only 14th and 15th
    });
  });

  describe('Integration scenarios', () => {
    it('should handle complete listen history workflow', () => {
      // Validate new listen history data
      const newHistoryData = {
        episodeId: 'episode-123',
        progressSeconds: 1710, // 95% of 1800 seconds
        completed: false,
      };

      expect(() => validateListenHistoryData(newHistoryData)).not.toThrow();

      // Check if episode should be marked as completed
      const isCompleted = isEpisodeCompleted(newHistoryData.progressSeconds, 1800);
      expect(isCompleted).toBe(true);

      // Calculate progress percentage
      const progress = calculateProgress(newHistoryData.progressSeconds, 1800);
      expect(progress).toBe(95);

      // Format listen time
      const formattedTime = formatListenTime(newHistoryData.progressSeconds);
      expect(formattedTime).toBe('28m');
    });

    it('should handle partial listen history workflow', () => {
      const partialHistoryData = {
        episodeId: 'episode-456',
        progressSeconds: 900, // 50% of 1800 seconds
        completed: false,
      };

      expect(() => validateListenHistoryData(partialHistoryData)).not.toThrow();

      const isCompleted = isEpisodeCompleted(partialHistoryData.progressSeconds, 1800);
      expect(isCompleted).toBe(false);

      const progress = calculateProgress(partialHistoryData.progressSeconds, 1800);
      expect(progress).toBe(50);

      const formattedTime = formatListenTime(partialHistoryData.progressSeconds);
      expect(formattedTime).toBe('15m');
    });
  });
});