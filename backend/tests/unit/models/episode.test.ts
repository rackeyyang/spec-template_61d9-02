import { EpisodeModel } from '../../../src/models/episode';
import { ValidationError } from '../../../src/middleware/error';

describe('Episode Model', () => {
  describe('validateEpisodeData', () => {
    it('should validate correct episode data', () => {
      const episodeData = {
        channelId: 'channel-123',
        title: 'Episode 1: Introduction to TypeScript',
        description: 'In this episode, we explore the basics of TypeScript',
        audioUrl: 'https://example.com/episode1.mp3',
        duration: 1800, // 30 minutes
        fileSize: 25600000, // 25.6 MB
        episodeNumber: 1,
        seasonNumber: 1,
        publishedAt: new Date(),
      };

      expect(() => EpisodeModel.validateEpisodeData(episodeData)).not.toThrow();
    });

    it('should reject missing required fields', () => {
      const episodeData = {
        title: 'Episode 1',
        description: 'Episode description',
        // Missing channelId, audioUrl, publishedAt
      };

      expect(() => EpisodeModel.validateEpisodeData(episodeData as any)).toThrow(ValidationError);
    });

    it('should reject invalid title length', () => {
      const episodeData = {
        channelId: 'channel-123',
        title: 'A', // Too short
        description: 'Episode description',
        audioUrl: 'https://example.com/episode.mp3',
        publishedAt: new Date(),
      };

      expect(() => EpisodeModel.validateEpisodeData(episodeData)).toThrow(ValidationError);

      const longTitleData = {
        channelId: 'channel-123',
        title: 'A'.repeat(301), // Too long
        description: 'Episode description',
        audioUrl: 'https://example.com/episode.mp3',
        publishedAt: new Date(),
      };

      expect(() => EpisodeModel.validateEpisodeData(longTitleData)).toThrow(ValidationError);
    });

    it('should reject invalid audio URL', () => {
      const episodeData = {
        channelId: 'channel-123',
        title: 'Episode 1',
        description: 'Episode description',
        audioUrl: 'not-a-url',
        publishedAt: new Date(),
      };

      expect(() => EpisodeModel.validateEpisodeData(episodeData)).toThrow(ValidationError);
    });

    it('should reject invalid duration', () => {
      const episodeData = {
        channelId: 'channel-123',
        title: 'Episode 1',
        description: 'Episode description',
        audioUrl: 'https://example.com/episode.mp3',
        duration: -100, // Negative duration
        publishedAt: new Date(),
      };

      expect(() => EpisodeModel.validateEpisodeData(episodeData)).toThrow(ValidationError);
    });

    it('should reject invalid episode number', () => {
      const episodeData = {
        channelId: 'channel-123',
        title: 'Episode 1',
        description: 'Episode description',
        audioUrl: 'https://example.com/episode.mp3',
        episodeNumber: 0, // Invalid episode number
        publishedAt: new Date(),
      };

      expect(() => EpisodeModel.validateEpisodeData(episodeData)).toThrow(ValidationError);
    });

    it('should allow optional fields to be undefined', () => {
      const episodeData = {
        channelId: 'channel-123',
        title: 'Episode 1',
        description: 'Episode description',
        audioUrl: 'https://example.com/episode.mp3',
        publishedAt: new Date(),
        // Optional fields not provided
      };

      expect(() => EpisodeModel.validateEpisodeData(episodeData)).not.toThrow();
    });
  });

  describe('validateProgressData', () => {
    it('should validate correct progress data', () => {
      const progressData = {
        progress: 900, // 15 minutes
        completed: false,
      };

      expect(() => EpisodeModel.validateProgressData(progressData)).not.toThrow();
    });

    it('should reject negative progress', () => {
      const progressData = {
        progress: -100,
        completed: false,
      };

      expect(() => EpisodeModel.validateProgressData(progressData)).toThrow(ValidationError);
    });

    it('should reject invalid completed value', () => {
      const progressData = {
        progress: 900,
        completed: 'not-boolean' as any,
      };

      expect(() => EpisodeModel.validateProgressData(progressData)).toThrow(ValidationError);
    });

    it('should require both progress and completed fields', () => {
      const incompleteData = {
        progress: 900,
        // Missing completed field
      };

      expect(() => EpisodeModel.validateProgressData(incompleteData as any)).toThrow(ValidationError);
    });
  });

  describe('validateSearchParams', () => {
    it('should validate correct search parameters', () => {
      const searchParams = {
        search: 'typescript',
        channelId: 'channel-123',
        minDuration: 300,
        maxDuration: 3600,
        sort: 'publishedAt',
        order: 'desc',
        page: 1,
        limit: 20,
      };

      expect(() => EpisodeModel.validateSearchParams(searchParams)).not.toThrow();
    });

    it('should reject invalid duration range', () => {
      const searchParams = {
        minDuration: 3600,
        maxDuration: 300, // Max less than min
      };

      expect(() => EpisodeModel.validateSearchParams(searchParams)).toThrow(ValidationError);
    });

    it('should reject invalid sort field', () => {
      const searchParams = {
        sort: 'invalid-field',
        order: 'asc',
      };

      expect(() => EpisodeModel.validateSearchParams(searchParams)).toThrow(ValidationError);
    });

    it('should allow empty search parameters', () => {
      const emptyParams = {};

      expect(() => EpisodeModel.validateSearchParams(emptyParams)).not.toThrow();
    });
  });

  describe('formatDuration', () => {
    it('should format duration in seconds to human readable format', () => {
      expect(EpisodeModel.formatDuration(60)).toBe('1:00');
      expect(EpisodeModel.formatDuration(90)).toBe('1:30');
      expect(EpisodeModel.formatDuration(3661)).toBe('1:01:01');
      expect(EpisodeModel.formatDuration(0)).toBe('0:00');
    });

    it('should handle edge cases', () => {
      expect(EpisodeModel.formatDuration(59)).toBe('0:59');
      expect(EpisodeModel.formatDuration(3600)).toBe('1:00:00');
      expect(EpisodeModel.formatDuration(7200)).toBe('2:00:00');
    });

    it('should handle very long durations', () => {
      const tenHours = 10 * 60 * 60;
      expect(EpisodeModel.formatDuration(tenHours)).toBe('10:00:00');
    });
  });

  describe('parseDuration', () => {
    it('should parse human readable duration to seconds', () => {
      expect(EpisodeModel.parseDuration('1:00')).toBe(60);
      expect(EpisodeModel.parseDuration('1:30')).toBe(90);
      expect(EpisodeModel.parseDuration('1:01:01')).toBe(3661);
      expect(EpisodeModel.parseDuration('0:00')).toBe(0);
    });

    it('should handle different formats', () => {
      expect(EpisodeModel.parseDuration('59')).toBe(59);
      expect(EpisodeModel.parseDuration('1:00:00')).toBe(3600);
      expect(EpisodeModel.parseDuration('2:00:00')).toBe(7200);
    });

    it('should throw error for invalid format', () => {
      expect(() => EpisodeModel.parseDuration('invalid')).toThrow(ValidationError);
      expect(() => EpisodeModel.parseDuration('1:60')).toThrow(ValidationError);
      expect(() => EpisodeModel.parseDuration('-1:00')).toThrow(ValidationError);
    });
  });

  describe('calculateProgress', () => {
    it('should calculate progress percentage', () => {
      expect(EpisodeModel.calculateProgress(900, 1800)).toBe(50); // 50%
      expect(EpisodeModel.calculateProgress(0, 1800)).toBe(0); // 0%
      expect(EpisodeModel.calculateProgress(1800, 1800)).toBe(100); // 100%
    });

    it('should handle edge cases', () => {
      expect(EpisodeModel.calculateProgress(100, 0)).toBe(0); // Division by zero
      expect(EpisodeModel.calculateProgress(2000, 1800)).toBe(100); // Over 100%
    });

    it('should round to nearest integer', () => {
      expect(EpisodeModel.calculateProgress(333, 1000)).toBe(33); // 33.3% -> 33%
      expect(EpisodeModel.calculateProgress(667, 1000)).toBe(67); // 66.7% -> 67%
    });
  });

  describe('generateTranscriptTimestamps', () => {
    it('should generate transcript with timestamps', () => {
      const transcript = 'Hello world. This is a test.';
      const duration = 120; // 2 minutes
      
      const timestamped = EpisodeModel.generateTranscriptTimestamps(transcript, duration);
      
      expect(timestamped).toContain('[00:00]');
      expect(timestamped).toContain('Hello world.');
      expect(timestamped).toContain('This is a test.');
    });

    it('should handle empty transcript', () => {
      const timestamped = EpisodeModel.generateTranscriptTimestamps('', 60);
      
      expect(timestamped).toBe('');
    });

    it('should distribute timestamps evenly', () => {
      const transcript = 'First sentence. Second sentence. Third sentence.';
      const duration = 180; // 3 minutes
      
      const timestamped = EpisodeModel.generateTranscriptTimestamps(transcript, duration);
      
      expect(timestamped).toContain('[00:00]');
      expect(timestamped).toContain('[01:00]');
      expect(timestamped).toContain('[02:00]');
    });
  });

  describe('extractAudioMetadata', () => {
    it('should extract metadata from audio URL', () => {
      const audioUrl = 'https://example.com/episode1.mp3';
      
      const metadata = EpisodeModel.extractAudioMetadata(audioUrl);
      
      expect(metadata).toMatchObject({
        format: 'mp3',
        filename: 'episode1.mp3',
        extension: '.mp3',
      });
    });

    it('should handle different audio formats', () => {
      const formats = ['mp3', 'wav', 'aac', 'm4a', 'ogg'];
      
      formats.forEach(format => {
        const audioUrl = `https://example.com/episode.${format}`;
        const metadata = EpisodeModel.extractAudioMetadata(audioUrl);
        
        expect(metadata.format).toBe(format);
        expect(metadata.extension).toBe(`.${format}`);
      });
    });

    it('should handle URLs without file extension', () => {
      const audioUrl = 'https://example.com/stream/episode123';
      
      const metadata = EpisodeModel.extractAudioMetadata(audioUrl);
      
      expect(metadata.format).toBe('unknown');
      expect(metadata.extension).toBe('');
    });
  });
});