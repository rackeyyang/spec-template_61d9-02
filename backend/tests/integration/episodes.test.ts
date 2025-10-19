import request from 'supertest';
import { createServer } from '../../src/server';
import { Express } from 'express';

describe('Episodes API Integration Tests', () => {
  let app: Express;
  let authToken: string;

  beforeAll(async () => {
    app = await createServer();
    
    // Create a test user and get auth token
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'episodes-test@example.com',
        password: 'password123',
        username: 'episodesuser',
      });
    
    authToken = registerResponse.body.data.token;
  });

  describe('GET /api/episodes/:id', () => {
    let episodeId: string;

    beforeEach(async () => {
      // Get a channel first, then get its episodes
      const channelsResponse = await request(app).get('/api/channels');
      if (channelsResponse.body.data.length > 0) {
        const channelId = channelsResponse.body.data[0].id;
        const channelResponse = await request(app).get(`/api/channels/${channelId}`);
        
        if (channelResponse.body.data.episodes.length > 0) {
          episodeId = channelResponse.body.data.episodes[0].id;
        } else {
          episodeId = 'non-existent';
        }
      } else {
        episodeId = 'non-existent';
      }
    });

    it('should return episode details', async () => {
      if (episodeId === 'non-existent') {
        return; // Skip if no episodes available
      }

      const response = await request(app)
        .get(`/api/episodes/${episodeId}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          id: episodeId,
          title: expect.any(String),
          description: expect.any(String),
          audioUrl: expect.any(String),
          duration: expect.any(Number),
          publishedAt: expect.any(String),
          channel: {
            id: expect.any(String),
            title: expect.any(String),
            authorName: expect.any(String),
          },
        },
      });
    });

    it('should return 404 for non-existent episode', async () => {
      const response = await request(app)
        .get('/api/episodes/non-existent-id')
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('not found'),
        code: 'NOT_FOUND',
      });
    });

    it('should include listen progress for authenticated users', async () => {
      if (episodeId === 'non-existent') {
        return; // Skip if no episodes available
      }

      const response = await request(app)
        .get(`/api/episodes/${episodeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toHaveProperty('listenProgress');
      expect(typeof response.body.data.listenProgress).toBe('number');
      expect(response.body.data.listenProgress).toBeGreaterThanOrEqual(0);
    });

    it('should not include listen progress for unauthenticated users', async () => {
      if (episodeId === 'non-existent') {
        return; // Skip if no episodes available
      }

      const response = await request(app)
        .get(`/api/episodes/${episodeId}`)
        .expect(200);

      expect(response.body.data).not.toHaveProperty('listenProgress');
    });

    it('should include related episodes from same channel', async () => {
      if (episodeId === 'non-existent') {
        return; // Skip if no episodes available
      }

      const response = await request(app)
        .get(`/api/episodes/${episodeId}`)
        .expect(200);

      expect(response.body.data).toHaveProperty('relatedEpisodes');
      expect(Array.isArray(response.body.data.relatedEpisodes)).toBe(true);
      
      if (response.body.data.relatedEpisodes.length > 0) {
        const relatedEpisode = response.body.data.relatedEpisodes[0];
        expect(relatedEpisode).toMatchObject({
          id: expect.any(String),
          title: expect.any(String),
          duration: expect.any(Number),
          publishedAt: expect.any(String),
        });
      }
    });
  });

  describe('POST /api/episodes/:id/progress', () => {
    let episodeId: string;

    beforeEach(async () => {
      // Get an episode ID for testing
      const channelsResponse = await request(app).get('/api/channels');
      if (channelsResponse.body.data.length > 0) {
        const channelId = channelsResponse.body.data[0].id;
        const channelResponse = await request(app).get(`/api/channels/${channelId}`);
        
        if (channelResponse.body.data.episodes.length > 0) {
          episodeId = channelResponse.body.data.episodes[0].id;
        } else {
          episodeId = 'non-existent';
        }
      } else {
        episodeId = 'non-existent';
      }
    });

    it('should update listen progress for authenticated users', async () => {
      if (episodeId === 'non-existent') {
        return; // Skip if no episodes available
      }

      const progressData = {
        progress: 120, // 2 minutes
        completed: false,
      };

      const response = await request(app)
        .post(`/api/episodes/${episodeId}/progress`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(progressData)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          progress: 120,
          completed: false,
        },
      });
    });

    it('should mark episode as completed', async () => {
      if (episodeId === 'non-existent') {
        return; // Skip if no episodes available
      }

      const progressData = {
        progress: 1800, // 30 minutes
        completed: true,
      };

      const response = await request(app)
        .post(`/api/episodes/${episodeId}/progress`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(progressData)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          progress: 1800,
          completed: true,
        },
      });
    });

    it('should require authentication', async () => {
      if (episodeId === 'non-existent') {
        return; // Skip if no episodes available
      }

      const progressData = {
        progress: 60,
        completed: false,
      };

      const response = await request(app)
        .post(`/api/episodes/${episodeId}/progress`)
        .send(progressData)
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('token'),
        code: 'MISSING_TOKEN',
      });
    });

    it('should validate progress data', async () => {
      if (episodeId === 'non-existent') {
        return; // Skip if no episodes available
      }

      const invalidProgressData = {
        progress: -10, // Invalid negative progress
        completed: 'not-boolean', // Invalid type
      };

      const response = await request(app)
        .post(`/api/episodes/${episodeId}/progress`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidProgressData)
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('validation'),
        code: 'VALIDATION_ERROR',
      });
    });

    it('should return 404 for non-existent episode', async () => {
      const progressData = {
        progress: 60,
        completed: false,
      };

      const response = await request(app)
        .post('/api/episodes/non-existent-id/progress')
        .set('Authorization', `Bearer ${authToken}`)
        .send(progressData)
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('not found'),
        code: 'NOT_FOUND',
      });
    });
  });

  describe('Episode Search and Filtering', () => {
    it('should search episodes by title', async () => {
      const response = await request(app)
        .get('/api/episodes?search=tech')
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: expect.any(Array),
      });

      if (response.body.data.length > 0) {
        expect(response.body.data[0]).toMatchObject({
          id: expect.any(String),
          title: expect.any(String),
          channelTitle: expect.any(String),
        });
      }
    });

    it('should filter episodes by duration range', async () => {
      const response = await request(app)
        .get('/api/episodes?minDuration=300&maxDuration=3600') // 5 minutes to 1 hour
        .expect(200);

      expect(response.body.success).toBe(true);
      
      response.body.data.forEach((episode: any) => {
        if (episode.duration) {
          expect(episode.duration).toBeGreaterThanOrEqual(300);
          expect(episode.duration).toBeLessThanOrEqual(3600);
        }
      });
    });

    it('should sort episodes by publish date', async () => {
      const response = await request(app)
        .get('/api/episodes?sort=publishedAt&order=desc')
        .expect(200);

      expect(response.body.success).toBe(true);
      
      const episodes = response.body.data;
      if (episodes.length > 1) {
        const firstDate = new Date(episodes[0].publishedAt);
        const secondDate = new Date(episodes[1].publishedAt);
        expect(firstDate.getTime()).toBeGreaterThanOrEqual(secondDate.getTime());
      }
    });
  });
});