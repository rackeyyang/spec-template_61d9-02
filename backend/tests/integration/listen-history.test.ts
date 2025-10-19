import request from 'supertest';
import { app } from '../../src/server';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

describe('Listen History API Integration Tests', () => {
  let authToken: string;
  let userId: string;
  let episodeId: string;
  let channelId: string;

  beforeAll(async () => {
    // Clean up test data
    await prisma.listenHistory.deleteMany();
    await prisma.favorite.deleteMany();
    await prisma.subscription.deleteMany();
    await prisma.episode.deleteMany();
    await prisma.podcastChannel.deleteMany();
    await prisma.user.deleteMany();

    // Create test user
    const hashedPassword = await bcrypt.hash('testpassword123', 10);
    const user = await prisma.user.create({
      data: {
        email: 'listen@test.com',
        username: 'listenuser',
        passwordHash: hashedPassword,
        emailVerified: true,
      },
    });

    userId = user.id;
    authToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    // Create test channel and episodes
    const channel = await prisma.podcastChannel.create({
      data: {
        name: 'Listen Test Channel',
        description: 'Test channel for listen history tests',
        imageUrl: 'https://example.com/test.jpg',
        category: 'Technology',
        subscriberCount: 100,
      },
    });

    channelId = channel.id;

    const episode = await prisma.episode.create({
      data: {
        title: 'Listen Test Episode',
        description: 'Test episode for listen history tests',
        audioUrl: 'https://example.com/test.mp3',
        duration: 1800, // 30 minutes
        channelId: channel.id,
        publishedAt: new Date(),
      },
    });

    episodeId = episode.id;
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.listenHistory.deleteMany();
    await prisma.favorite.deleteMany();
    await prisma.subscription.deleteMany();
    await prisma.episode.deleteMany();
    await prisma.podcastChannel.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('GET /api/listen-history', () => {
    beforeAll(async () => {
      // Create test listen history entries
      await prisma.listenHistory.create({
        data: {
          userId: userId,
          episodeId: episodeId,
          progressSeconds: 900, // 15 minutes
          completed: false,
          lastListenedAt: new Date(),
          listenCount: 1,
        },
      });
    });

    it('should return user listen history with pagination', async () => {
      const response = await request(app)
        .get('/api/listen-history')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          history: expect.any(Array),
          total: expect.any(Number),
          page: 1,
          totalPages: expect.any(Number),
        },
      });

      expect(response.body.data.history.length).toBeGreaterThanOrEqual(1);
      expect(response.body.data.history[0]).toMatchObject({
        id: expect.any(String),
        progressSeconds: expect.any(Number),
        completed: expect.any(Boolean),
        lastListenedAt: expect.any(String),
        listenCount: expect.any(Number),
        episode: {
          id: expect.any(String),
          title: expect.any(String),
          description: expect.any(String),
          audioUrl: expect.any(String),
          duration: expect.any(Number),
          channel: {
            id: expect.any(String),
            name: expect.any(String),
            imageUrl: expect.any(String),
          },
        },
      });
    });

    it('should support filtering by completion status', async () => {
      const response = await request(app)
        .get('/api/listen-history')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ completed: false })
        .expect(200);

      expect(response.body.success).toBe(true);
      response.body.data.history.forEach((item: any) => {
        expect(item.completed).toBe(false);
      });
    });

    it('should support sorting by last listened date', async () => {
      const response = await request(app)
        .get('/api/listen-history')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ sortBy: 'lastListenedAt', order: 'desc' })
        .expect(200);

      expect(response.body.success).toBe(true);
      const history = response.body.data.history;
      if (history.length > 1) {
        const firstDate = new Date(history[0].lastListenedAt);
        const secondDate = new Date(history[1].lastListenedAt);
        expect(firstDate.getTime()).toBeGreaterThanOrEqual(secondDate.getTime());
      }
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/listen-history')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Authentication required',
      });
    });
  });

  describe('POST /api/listen-history', () => {
    it('should create or update listen history entry', async () => {
      const historyData = {
        episodeId: episodeId,
        progressSeconds: 1200, // 20 minutes
        completed: false,
      };

      const response = await request(app)
        .post('/api/listen-history')
        .set('Authorization', `Bearer ${authToken}`)
        .send(historyData)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          history: {
            id: expect.any(String),
            userId: userId,
            episodeId: episodeId,
            progressSeconds: 1200,
            completed: false,
            listenCount: expect.any(Number),
            lastListenedAt: expect.any(String),
          },
        },
      });
    });

    it('should update existing listen history entry', async () => {
      // First create an entry
      await request(app)
        .post('/api/listen-history')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          episodeId: episodeId,
          progressSeconds: 600,
          completed: false,
        });

      // Then update it
      const response = await request(app)
        .post('/api/listen-history')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          episodeId: episodeId,
          progressSeconds: 1500,
          completed: false,
        })
        .expect(200);

      expect(response.body.data.history.progressSeconds).toBe(1500);
      expect(response.body.data.history.listenCount).toBeGreaterThan(1);
    });

    it('should mark episode as completed when progress reaches end', async () => {
      const response = await request(app)
        .post('/api/listen-history')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          episodeId: episodeId,
          progressSeconds: 1800, // Full duration
          completed: true,
        })
        .expect(200);

      expect(response.body.data.history.completed).toBe(true);
      expect(response.body.data.history.progressSeconds).toBe(1800);
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/listen-history')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          progressSeconds: 600,
          // Missing episodeId
        })
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('Episode ID is required'),
      });
    });

    it('should validate progress seconds range', async () => {
      const response = await request(app)
        .post('/api/listen-history')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          episodeId: episodeId,
          progressSeconds: -100, // Invalid negative value
        })
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('Progress seconds must be non-negative'),
      });
    });

    it('should validate episode exists', async () => {
      const response = await request(app)
        .post('/api/listen-history')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          episodeId: 'non-existent-id',
          progressSeconds: 600,
        })
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('Episode not found'),
      });
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/listen-history')
        .send({
          episodeId: episodeId,
          progressSeconds: 600,
        })
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Authentication required',
      });
    });
  });

  describe('GET /api/listen-history/:episodeId', () => {
    beforeAll(async () => {
      // Ensure we have a listen history entry for this episode
      await prisma.listenHistory.upsert({
        where: {
          userId_episodeId: {
            userId: userId,
            episodeId: episodeId,
          },
        },
        create: {
          userId: userId,
          episodeId: episodeId,
          progressSeconds: 750,
          completed: false,
          lastListenedAt: new Date(),
          listenCount: 1,
        },
        update: {
          progressSeconds: 750,
          lastListenedAt: new Date(),
        },
      });
    });

    it('should return listen history for specific episode', async () => {
      const response = await request(app)
        .get(`/api/listen-history/${episodeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          history: {
            id: expect.any(String),
            userId: userId,
            episodeId: episodeId,
            progressSeconds: expect.any(Number),
            completed: expect.any(Boolean),
            listenCount: expect.any(Number),
            lastListenedAt: expect.any(String),
          },
        },
      });
    });

    it('should return 404 if no history exists for episode', async () => {
      // Create another episode without history
      const anotherEpisode = await prisma.episode.create({
        data: {
          title: 'Another Episode',
          description: 'Another test episode',
          audioUrl: 'https://example.com/another.mp3',
          duration: 1200,
          channelId: channelId,
          publishedAt: new Date(),
        },
      });

      const response = await request(app)
        .get(`/api/listen-history/${anotherEpisode.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Listen history not found for this episode',
      });
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get(`/api/listen-history/${episodeId}`)
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Authentication required',
      });
    });
  });

  describe('DELETE /api/listen-history/:episodeId', () => {
    beforeAll(async () => {
      // Create a listen history entry to delete
      await prisma.listenHistory.upsert({
        where: {
          userId_episodeId: {
            userId: userId,
            episodeId: episodeId,
          },
        },
        create: {
          userId: userId,
          episodeId: episodeId,
          progressSeconds: 500,
          completed: false,
          lastListenedAt: new Date(),
          listenCount: 1,
        },
        update: {
          progressSeconds: 500,
        },
      });
    });

    it('should delete listen history for specific episode', async () => {
      const response = await request(app)
        .delete(`/api/listen-history/${episodeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        message: 'Listen history deleted successfully',
      });

      // Verify deletion
      const deletedHistory = await prisma.listenHistory.findUnique({
        where: {
          userId_episodeId: {
            userId: userId,
            episodeId: episodeId,
          },
        },
      });

      expect(deletedHistory).toBeNull();
    });

    it('should return 404 if no history exists to delete', async () => {
      const response = await request(app)
        .delete(`/api/listen-history/${episodeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Listen history not found for this episode',
      });
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .delete(`/api/listen-history/${episodeId}`)
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Authentication required',
      });
    });
  });

  describe('GET /api/listen-history/stats', () => {
    beforeAll(async () => {
      // Create multiple listen history entries for stats
      const episodes = await prisma.episode.findMany({ take: 2 });
      
      for (const episode of episodes) {
        await prisma.listenHistory.upsert({
          where: {
            userId_episodeId: {
              userId: userId,
              episodeId: episode.id,
            },
          },
          create: {
            userId: userId,
            episodeId: episode.id,
            progressSeconds: Math.floor(episode.duration * 0.8), // 80% progress
            completed: episode.id === episodes[0].id, // First one completed
            lastListenedAt: new Date(),
            listenCount: 2,
          },
          update: {
            progressSeconds: Math.floor(episode.duration * 0.8),
            listenCount: 2,
          },
        });
      }
    });

    it('should return listen history statistics', async () => {
      const response = await request(app)
        .get('/api/listen-history/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          stats: {
            totalEpisodes: expect.any(Number),
            completedEpisodes: expect.any(Number),
            totalListenTime: expect.any(Number),
            averageProgress: expect.any(Number),
            streakDays: expect.any(Number),
            favoriteCategory: expect.any(String),
          },
        },
      });

      expect(response.body.data.stats.totalEpisodes).toBeGreaterThanOrEqual(1);
      expect(response.body.data.stats.totalListenTime).toBeGreaterThan(0);
      expect(response.body.data.stats.averageProgress).toBeGreaterThanOrEqual(0);
      expect(response.body.data.stats.averageProgress).toBeLessThanOrEqual(100);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/listen-history/stats')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Authentication required',
      });
    });
  });
});