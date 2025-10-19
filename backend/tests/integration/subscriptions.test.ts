import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import app from '../../src/server';
import { prisma } from '../../src/config/database';
import { connectRedis, redisClient } from '../../src/config/redis';
import jwt from 'jsonwebtoken';

describe('Subscriptions API Contract Tests', () => {
  let authToken: string;
  let userId: string;
  let channelId: string;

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

    // Generate auth token
    authToken = jwt.sign(
      { userId: testUser.id, username: testUser.username },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.subscription.deleteMany({
      where: { userId },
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
    // Clean up subscriptions before each test
    await prisma.subscription.deleteMany({
      where: { userId },
    });
  });

  describe('POST /api/subscriptions', () => {
    it('should create a new subscription with valid data', async () => {
      const subscriptionData = {
        channelId,
      };

      const response = await request(app)
        .post('/api/subscriptions')
        .set('Authorization', `Bearer ${authToken}`)
        .send(subscriptionData)
        .expect(201);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          id: expect.any(String),
          userId,
          channelId,
          subscribedAt: expect.any(String),
          notifications: true,
        },
      });
    });

    it('should return 400 for missing channelId', async () => {
      const response = await request(app)
        .post('/api/subscriptions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('channelId'),
      });
    });

    it('should return 404 for non-existent channel', async () => {
      const response = await request(app)
        .post('/api/subscriptions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ channelId: 'non-existent-id' })
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('Channel not found'),
      });
    });

    it('should return 409 for duplicate subscription', async () => {
      // Create initial subscription
      await request(app)
        .post('/api/subscriptions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ channelId })
        .expect(201);

      // Try to create duplicate
      const response = await request(app)
        .post('/api/subscriptions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ channelId })
        .expect(409);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('already subscribed'),
      });
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/subscriptions')
        .send({ channelId })
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('token'),
      });
    });
  });

  describe('GET /api/subscriptions', () => {
    beforeEach(async () => {
      // Create test subscriptions
      await prisma.subscription.create({
        data: {
          userId,
          channelId,
          notifications: true,
        },
      });
    });

    it('should return user subscriptions with channel details', async () => {
      const response = await request(app)
        .get('/api/subscriptions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          subscriptions: expect.arrayContaining([
            expect.objectContaining({
              id: expect.any(String),
              userId,
              channelId,
              subscribedAt: expect.any(String),
              notifications: true,
              channel: expect.objectContaining({
                id: channelId,
                title: 'Test Channel',
                description: 'Test Description',
                imageUrl: expect.any(String),
                category: 'Technology',
              }),
            }),
          ]),
          total: expect.any(Number),
        },
      });
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get('/api/subscriptions?page=1&limit=10')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toHaveProperty('subscriptions');
      expect(response.body.data).toHaveProperty('total');
      expect(response.body.data).toHaveProperty('hasMore');
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/subscriptions')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('token'),
      });
    });
  });

  describe('PUT /api/subscriptions/:id', () => {
    let subscriptionId: string;

    beforeEach(async () => {
      const subscription = await prisma.subscription.create({
        data: {
          userId,
          channelId,
          notifications: true,
        },
      });
      subscriptionId = subscription.id;
    });

    it('should update subscription notifications', async () => {
      const updateData = {
        notifications: false,
      };

      const response = await request(app)
        .put(`/api/subscriptions/${subscriptionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          id: subscriptionId,
          notifications: false,
        },
      });
    });

    it('should return 404 for non-existent subscription', async () => {
      const response = await request(app)
        .put('/api/subscriptions/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ notifications: false })
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('Subscription not found'),
      });
    });

    it('should return 403 for unauthorized access', async () => {
      // Create another user's subscription
      const otherUser = await prisma.user.create({
        data: {
          username: 'otheruser',
          email: 'other@example.com',
          passwordHash: 'hashedpassword',
        },
      });

      const otherSubscription = await prisma.subscription.create({
        data: {
          userId: otherUser.id,
          channelId,
          notifications: true,
        },
      });

      const response = await request(app)
        .put(`/api/subscriptions/${otherSubscription.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ notifications: false })
        .expect(403);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('access'),
      });

      // Clean up
      await prisma.subscription.delete({ where: { id: otherSubscription.id } });
      await prisma.user.delete({ where: { id: otherUser.id } });
    });
  });

  describe('DELETE /api/subscriptions/:id', () => {
    let subscriptionId: string;

    beforeEach(async () => {
      const subscription = await prisma.subscription.create({
        data: {
          userId,
          channelId,
          notifications: true,
        },
      });
      subscriptionId = subscription.id;
    });

    it('should delete subscription successfully', async () => {
      const response = await request(app)
        .delete(`/api/subscriptions/${subscriptionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        message: expect.stringContaining('unsubscribed'),
      });

      // Verify deletion
      const subscription = await prisma.subscription.findUnique({
        where: { id: subscriptionId },
      });
      expect(subscription).toBeNull();
    });

    it('should return 404 for non-existent subscription', async () => {
      const response = await request(app)
        .delete('/api/subscriptions/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('Subscription not found'),
      });
    });

    it('should return 403 for unauthorized access', async () => {
      // Create another user's subscription
      const otherUser = await prisma.user.create({
        data: {
          username: 'otheruser',
          email: 'other@example.com',
          passwordHash: 'hashedpassword',
        },
      });

      const otherSubscription = await prisma.subscription.create({
        data: {
          userId: otherUser.id,
          channelId,
          notifications: true,
        },
      });

      const response = await request(app)
        .delete(`/api/subscriptions/${otherSubscription.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);

      expect(response.body).toMatchObject({
        success: false,
        error: expect.stringContaining('access'),
      });

      // Clean up
      await prisma.subscription.delete({ where: { id: otherSubscription.id } });
      await prisma.user.delete({ where: { id: otherUser.id } });
    });
  });
});