import { beforeAll, afterAll, beforeEach, afterEach } from '@jest/globals';
import { PrismaClient } from '@prisma/client';
import { createRedisClient } from '../src/config/redis';

// Test database instance
let prisma: PrismaClient;
let redisClient: any;

beforeAll(async () => {
  // Setup test database
  prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL || 'mysql://test_user:test_password@localhost:3306/test_podcast_db',
      },
    },
  });

  // Setup test Redis
  redisClient = createRedisClient();
  
  try {
    await prisma.$connect();
    await redisClient.connect();
  } catch (error) {
    console.warn('Test database/Redis not available, some tests may be skipped');
  }
});

afterAll(async () => {
  if (prisma) {
    await prisma.$disconnect();
  }
  if (redisClient) {
    await redisClient.disconnect();
  }
});

beforeEach(async () => {
  // Clean up database before each test
  if (prisma) {
    try {
      await prisma.listenHistory.deleteMany();
      await prisma.favorite.deleteMany();
      await prisma.subscription.deleteMany();
      await prisma.episode.deleteMany();
      await prisma.podcastChannel.deleteMany();
      await prisma.user.deleteMany();
    } catch (error) {
      // Ignore cleanup errors in case tables don't exist yet
    }
  }

  // Clean up Redis before each test
  if (redisClient) {
    try {
      await redisClient.flushAll();
    } catch (error) {
      // Ignore cleanup errors
    }
  }
});

// Make test instances available globally
global.testPrisma = prisma;
global.testRedis = redisClient;