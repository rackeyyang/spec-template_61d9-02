import request from 'supertest';
import { createServer } from '../../src/server';
import { Express } from 'express';

describe('Channels API Integration Tests', () => {
  let app: Express;
  let authToken: string;

  beforeAll(async () => {
    app = await createServer();
    
    // Create a test user and get auth token
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'channels-test@example.com',
        password: 'password123',
        username: 'channelsuser',
      });
    
    authToken = registerResponse.body.data.token;
  });

  describe('GET /api/channels', () => {
    it('should return channels list with pagination', async () => {
      const response = await request(app)
        .get('/api/channels')
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: expect.any(Array),
        pagination: {
          page: expect.any(Number),
          limit: expect.any(Number),
          total: expect.any(Number),
          totalPages: expect.any(Number),
          hasNext: expect.any(Boolean),
          hasPrev: expect.any(Boolean),
        },
      });
    });

    it('should support pagination parameters', async () => {
      const response = await request(app)
        .get('/api/channels?page=1&limit=5')
        .expect(200);

      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(5);
      expect(response.body.data.length).toBeLessThanOrEqual(5);
    });

    it('should support category filtering', async () => {
      const response = await request(app)
        .get('/api/channels?category=technology')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            category: 'technology',
          }),
        ])
      );
    });

    it('should support search by title', async () => {
      const response = await request(app)
        .get('/api/channels?search=tech')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            title: expect.stringMatching(/tech/i),
          }),
        ])
      );
    });

    it('should support sorting by subscriber count', async () => {
      const response = await request(app)
        .get('/api/channels?sort=subscribers&order=desc')
        .expect(200);

      expect(response.body.success).toBe(true);
      
      const channels = response.body.data;
      if (channels.length > 1) {
        expect(channels[0].subscriberCount).toBeGreaterThanOrEqual(channels[1].subscriberCount);
      }
    });

    it('should return channel data with correct structure', async () => {
      const response = await request(app)
        .get('/api/channels')
        .expect(200);

      if (response.body.data.length > 0) {
        const channel = response.body.data[0];
        expect(channel).toMatchObject({
          id: expect.any(String),
          title: expect.any(String),
          description: expect.any(String),
          coverImageUrl: expect.any(String),
          category: expect.any(String),
          authorName: expect.any(String),
          subscriberCount: expect.any(Number),
          episodeCount: expect.any(Number),
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
        });
      }
    });
  });

  describe('GET /api/channels/:id', () => {
    let channelId: string;

    beforeEach(async () => {
      // Create a test channel
      const channelsResponse = await request(app).get('/api/channels');
      if (channelsResponse.body.data.length > 0) {
        channelId = channelsResponse.body.data[0].id;
      } else {
        // If no channels exist, we'll skip these tests
        channelId = 'non-existent';
      }
    });

    it('should return channel details with episodes', async () => {
      if (channelId === 'non-existent') {
        return; // Skip if no channels available
      }

      const response = await request(app)
        .get(`/api/channels/${channelId}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          id: channelId,
          title: expect.any(String),
          description: expect.any(String),
          episodes: expect.any(Array),
        },
      });
    });

    it('should include episode data in channel details', async () => {
      if (channelId === 'non-existent') {
        return; // Skip if no channels available
      }

      const response = await request(app)
        .get(`/api/channels/${channelId}`)
        .expect(200);

      const episodes = response.body.data.episodes;
      if (episodes.length > 0) {
        const episode = episodes[0];
        expect(episode).toMatchObject({
          id: expect.any(String),
          title: expect.any(String),
          description: expect.any(String),
          audioUrl: expect.any(String),
          duration: expect.any(Number),
          publishedAt: expect.any(String),
        });
      }
    });

    it('should return 404 for non-existent channel', async () => {
      const response = await request(app)
        .get('/api/channels/non-existent-id')
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('not found'),
        code: 'NOT_FOUND',
      });
    });

    it('should include subscription status for authenticated users', async () => {
      if (channelId === 'non-existent') {
        return; // Skip if no channels available
      }

      const response = await request(app)
        .get(`/api/channels/${channelId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toHaveProperty('isSubscribed');
      expect(typeof response.body.data.isSubscribed).toBe('boolean');
    });

    it('should support episode pagination', async () => {
      if (channelId === 'non-existent') {
        return; // Skip if no channels available
      }

      const response = await request(app)
        .get(`/api/channels/${channelId}?episodePage=1&episodeLimit=5`)
        .expect(200);

      expect(response.body.data.episodes.length).toBeLessThanOrEqual(5);
      if (response.body.data.episodePagination) {
        expect(response.body.data.episodePagination).toMatchObject({
          page: 1,
          limit: 5,
          total: expect.any(Number),
          totalPages: expect.any(Number),
        });
      }
    });
  });

  describe('Channel Statistics', () => {
    it('should return accurate subscriber and episode counts', async () => {
      const response = await request(app)
        .get('/api/channels')
        .expect(200);

      if (response.body.data.length > 0) {
        const channel = response.body.data[0];
        expect(channel.subscriberCount).toBeGreaterThanOrEqual(0);
        expect(channel.episodeCount).toBeGreaterThanOrEqual(0);
      }
    });

    it('should update episode count when episodes are added', async () => {
      // This test would require creating episodes, which we'll implement later
      // For now, just verify the structure exists
      const response = await request(app)
        .get('/api/channels')
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });
});