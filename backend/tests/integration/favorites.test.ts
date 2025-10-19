import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import app from '../../src/server';
import { prisma } from '../../src/config/database';
import { connectRedis, redisClient } from '../../src/config/redis';
import jwt from 'jsonwebtoken';

describe('Favorites API Contract Tests', () => {
  let authToken: string;
  let userId: string;
  let channelId: string;
  let episodeId: string;

  beforeAll(async () => {
    await connectRedis();
    
    // Create test user
    const testUser = await prisma.user.create({
      data: {
        username: 'testuser',
        email: 'test@example.com',
        passwordHash: 'hashedpassword',
      },
    });
    userId = testUser.id;

    // Create test channel
    const testChannel = await prisma.podcastChannel.create({
      data: {
        title: 'Test Channel',
        description: 'Test Description',
        imageUrl: 'https://example.com/image.jpg',
        rssUrl: 'https://example.com/rss.xml',
        category: 'Technology',
        language: 'zh-CN',
        isActive: true,
      },
    });
    channelId = testChannel.id;

    // Create test episode
    const testEpisode = await prisma.episode.create({
      data: {
        title: 'Test Episode',
        description: 'Test Episode Description',
        audioUrl: 'https://example.com/audio.mp3',
        duration: 3600,
        publishedAt: new Date(),
        channelId,
      },
    });
    episodeId = testEpisode.id;

    // Generate auth token
    authToken = jwt.sign(
      { userId: testUser.id, username: testUser.username },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.favorite.deleteMany({
      where: { userId },
    });
    await prisma.episode.deleteMany({
      where: { channelId },
    });
    await prisma.podcastChannel.deleteMany({
      where: { id: channelId },
    });
    await prisma.user.deleteMany({
      where: { id: userId },
    });
    
    await prisma.$disconnect();
    if (redisClient) {
      await redisClient.quit();
    }
  });

  beforeEach(async () => {
    // Clean up favorites before each test
    await prisma.favorite.deleteMany({
      where: { userId },
    });
  });

  describe('POST /api/favorites', () => {
    it('should create a new favorite with valid data', async () => {
      const favoriteData = {
        episodeId,
      };

      const response = await request(app)
        .post('/api/favorites')
        .set('Authorization', `Bearer ${authToken}`)
        .send(favoriteData)
        .expect(201);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          id: expect.any(String),
          userId,
          episodeId,
          favoritedAt: expect.any(String),
        },
      });
    });

    it('should return 400 for missing episodeId', async () => {
      const response = await request(app)
        .post('/api/favorites')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('episodeId'),
      });
    });

    it('should return 404 for non-existent episode', async () => {
      const response = await request(app)
        .post('/api/favorites')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ episodeId: 'non-existent-id' })
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('Episode not found'),
      });
    });

    it('should return 409 for duplicate favorite', async () => {
      // Create initial favorite
      await request(app)
        .post('/api/favorites')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ episodeId })
        .expect(201);

      // Try to create duplicate
      const response = await request(app)
        .post('/api/favorites')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ episodeId })
        .expect(409);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('already favorited'),
      });
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/favorites')
        .send({ episodeId })
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('token'),
      });
    });
  });

  describe('GET /api/favorites', () => {
    beforeEach(async () => {
      // Create test favorite
      await prisma.favorite.create({
        data: {
          userId,
          episodeId,
        },
      });
    });

    it('should return user favorites with episode details', async () => {
      const response = await request(app)
        .get('/api/favorites')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          favorites: expect.arrayContaining([
            expect.objectContaining({
              id: expect.any(String),
              userId,
              episodeId,
              favoritedAt: expect.any(String),
              episode: expect.objectContaining({
                id: episodeId,
                title: 'Test Episode',
                description: 'Test Episode Description',
                audioUrl: expect.any(String),
                duration: 3600,
                channel: expect.objectContaining({
                  id: channelId,
                  title: 'Test Channel',
                }),
              }),
            }),
          ]),
          total: expect.any(Number),
        },
      });
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get('/api/favorites?page=1&limit=10')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toHaveProperty('favorites');
      expect(response.body.data).toHaveProperty('total');
      expect(response.body.data).toHaveProperty('hasMore');
    });

    it('should support filtering by category', async () => {
      const response = await request(app)
        .get('/api/favorites?category=Technology')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toHaveProperty('favorites');
      expect(Array.isArray(response.body.data.favorites)).toBe(true);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/favorites')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('token'),
      });
    });
  });

  describe('DELETE /api/favorites/:id', () => {
    let favoriteId: string;

    beforeEach(async () => {
      const favorite = await prisma.favorite.create({
        data: {
          userId,
          episodeId,
        },
      });
      favoriteId = favorite.id;
    });

    it('should delete favorite successfully', async () => {
      const response = await request(app)
        .delete(`/api/favorites/${favoriteId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        message: expect.stringContaining('removed from favorites'),
      });

      // Verify deletion
      const favorite = await prisma.favorite.findUnique({
        where: { id: favoriteId },
      });
      expect(favorite).toBeNull();
    });

    it('should return 404 for non-existent favorite', async () => {
      const response = await request(app)
        .delete('/api/favorites/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('Favorite not found'),
      });
    });

    it('should return 403 for unauthorized access', async () => {
      // Create another user's favorite
      const otherUser = await prisma.user.create({
        data: {
          username: 'otheruser',
          email: 'other@example.com',
          passwordHash: 'hashedpassword',
        },
      });

      const otherFavorite = await prisma.favorite.create({
        data: {
          userId: otherUser.id,
          episodeId,
        },
      });

      const response = await request(app)
        .delete(`/api/favorites/${otherFavorite.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('access'),
      });

      // Clean up
      await prisma.favorite.delete({ where: { id: otherFavorite.id } });
      await prisma.user.delete({ where: { id: otherUser.id } });
    });
  });

  describe('DELETE /api/favorites/episode/:episodeId', () => {
    beforeEach(async () => {
      await prisma.favorite.create({
        data: {
          userId,
          episodeId,
        },
      });
    });

    it('should remove favorite by episode ID', async () => {
      const response = await request(app)
        .delete(`/api/favorites/episode/${episodeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        message: expect.stringContaining('removed from favorites'),
      });

      // Verify deletion
      const favorite = await prisma.favorite.findFirst({
        where: { userId, episodeId },
      });
      expect(favorite).toBeNull();
    });

    it('should return 404 for non-favorited episode', async () => {
      // Delete the favorite first
      await prisma.favorite.deleteMany({
        where: { userId, episodeId },
      });

      const response = await request(app)
        .delete(`/api/favorites/episode/${episodeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('not in favorites'),
      });
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .delete(`/api/favorites/episode/${episodeId}`)
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('token'),
      });
    });
  });
});