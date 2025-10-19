import request from 'supertest';
import { app } from '../../src/server';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

describe('Profile API Integration Tests', () => {
  let authToken: string;
  let userId: string;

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
        email: 'profile@test.com',
        username: 'profileuser',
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

    // Create test channel and episodes for profile data
    const channel = await prisma.podcastChannel.create({
      data: {
        name: 'Test Channel',
        description: 'Test channel for profile tests',
        imageUrl: 'https://example.com/test.jpg',
        category: 'Technology',
        subscriberCount: 100,
      },
    });

    const episode = await prisma.episode.create({
      data: {
        title: 'Test Episode',
        description: 'Test episode for profile tests',
        audioUrl: 'https://example.com/test.mp3',
        duration: 1800,
        channelId: channel.id,
        publishedAt: new Date(),
      },
    });

    // Create test subscription and listen history
    await prisma.subscription.create({
      data: {
        userId: user.id,
        channelId: channel.id,
      },
    });

    await prisma.listenHistory.create({
      data: {
        userId: user.id,
        episodeId: episode.id,
        progressSeconds: 900,
        completed: false,
        lastListenedAt: new Date(),
        listenCount: 1,
      },
    });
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

  describe('GET /api/profile', () => {
    it('should return user profile with statistics', async () => {
      const response = await request(app)
        .get('/api/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          user: {
            id: userId,
            email: 'profile@test.com',
            username: 'profileuser',
            emailVerified: true,
          },
          statistics: {
            subscriptionsCount: expect.any(Number),
            favoritesCount: expect.any(Number),
            listenHistoryCount: expect.any(Number),
            totalListenTime: expect.any(Number),
          },
        },
      });

      expect(response.body.data.statistics.subscriptionsCount).toBeGreaterThanOrEqual(1);
      expect(response.body.data.statistics.listenHistoryCount).toBeGreaterThanOrEqual(1);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/profile')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Authentication required',
      });
    });

    it('should return 401 with invalid token', async () => {
      const response = await request(app)
        .get('/api/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.any(String),
      });
    });
  });

  describe('PUT /api/profile', () => {
    it('should update user profile successfully', async () => {
      const updateData = {
        username: 'updateduser',
        avatarUrl: 'https://example.com/avatar.jpg',
      };

      const response = await request(app)
        .put('/api/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          user: {
            id: userId,
            username: 'updateduser',
            avatarUrl: 'https://example.com/avatar.jpg',
          },
        },
      });

      // Verify the update in database
      const updatedUser = await prisma.user.findUnique({
        where: { id: userId },
      });

      expect(updatedUser?.username).toBe('updateduser');
      expect(updatedUser?.avatarUrl).toBe('https://example.com/avatar.jpg');
    });

    it('should validate username length', async () => {
      const response = await request(app)
        .put('/api/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ username: 'ab' }) // Too short
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('Username must be between 3 and 30 characters'),
      });
    });

    it('should validate username uniqueness', async () => {
      // Create another user
      const hashedPassword = await bcrypt.hash('password123', 10);
      await prisma.user.create({
        data: {
          email: 'other@test.com',
          username: 'existinguser',
          passwordHash: hashedPassword,
        },
      });

      const response = await request(app)
        .put('/api/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ username: 'existinguser' })
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('Username already exists'),
      });
    });

    it('should validate avatar URL format', async () => {
      const response = await request(app)
        .put('/api/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ avatarUrl: 'invalid-url' })
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('Invalid avatar URL'),
      });
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .put('/api/profile')
        .send({ username: 'newname' })
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Authentication required',
      });
    });
  });

  describe('GET /api/profile/subscriptions', () => {
    it('should return user subscriptions with pagination', async () => {
      const response = await request(app)
        .get('/api/profile/subscriptions')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          subscriptions: expect.any(Array),
          total: expect.any(Number),
          page: 1,
          totalPages: expect.any(Number),
        },
      });

      expect(response.body.data.subscriptions.length).toBeGreaterThanOrEqual(1);
      expect(response.body.data.subscriptions[0]).toMatchObject({
        id: expect.any(String),
        subscribedAt: expect.any(String),
        channel: {
          id: expect.any(String),
          name: expect.any(String),
          description: expect.any(String),
          imageUrl: expect.any(String),
          category: expect.any(String),
        },
      });
    });

    it('should support pagination parameters', async () => {
      const response = await request(app)
        .get('/api/profile/subscriptions')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 5 })
        .expect(200);

      expect(response.body.data.page).toBe(1);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/profile/subscriptions')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Authentication required',
      });
    });
  });

  describe('GET /api/profile/favorites', () => {
    beforeAll(async () => {
      // Create a favorite for testing
      const episode = await prisma.episode.findFirst();
      if (episode) {
        await prisma.favorite.create({
          data: {
            userId: userId,
            episodeId: episode.id,
          },
        });
      }
    });

    it('should return user favorites with pagination', async () => {
      const response = await request(app)
        .get('/api/profile/favorites')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          favorites: expect.any(Array),
          total: expect.any(Number),
          page: 1,
          totalPages: expect.any(Number),
        },
      });

      if (response.body.data.favorites.length > 0) {
        expect(response.body.data.favorites[0]).toMatchObject({
          id: expect.any(String),
          favoritedAt: expect.any(String),
          episode: {
            id: expect.any(String),
            title: expect.any(String),
            description: expect.any(String),
            audioUrl: expect.any(String),
            duration: expect.any(Number),
            channel: {
              id: expect.any(String),
              name: expect.any(String),
            },
          },
        });
      }
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/profile/favorites')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Authentication required',
      });
    });
  });

  describe('DELETE /api/profile', () => {
    it('should delete user account and all related data', async () => {
      // Create a separate user for deletion test
      const hashedPassword = await bcrypt.hash('password123', 10);
      const userToDelete = await prisma.user.create({
        data: {
          email: 'delete@test.com',
          username: 'deleteuser',
          passwordHash: hashedPassword,
        },
      });

      const deleteToken = jwt.sign(
        { userId: userToDelete.id, email: userToDelete.email },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .delete('/api/profile')
        .set('Authorization', `Bearer ${deleteToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        message: 'Account deleted successfully',
      });

      // Verify user is deleted
      const deletedUser = await prisma.user.findUnique({
        where: { id: userToDelete.id },
      });

      expect(deletedUser).toBeNull();
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .delete('/api/profile')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Authentication required',
      });
    });
  });
});