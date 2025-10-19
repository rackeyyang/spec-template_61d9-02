import { createClient } from 'redis';
import { logger } from '../utils/logger';

export type RedisClient = ReturnType<typeof createClient>;

let redisClient: RedisClient | null = null;

export const createRedisClient = (): RedisClient => {
  if (redisClient) {
    return redisClient;
  }

  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  
  redisClient = createClient({
    url: redisUrl,
    socket: {
      reconnectStrategy: (retries: number): number => {
        if (retries > 10) {
          logger.error('Redis connection failed after 10 retries');
          return new Error('Redis connection failed') as never;
        }
        return Math.min(retries * 50, 1000);
      },
    },
  });

  redisClient.on('error', (err: Error) => {
    logger.error('Redis Client Error:', err);
  });

  redisClient.on('connect', () => {
    logger.info('Redis Client Connected');
  });

  redisClient.on('ready', () => {
    logger.info('Redis Client Ready');
  });

  redisClient.on('end', () => {
    logger.info('Redis Client Disconnected');
  });

  return redisClient;
};

export const connectRedis = async (): Promise<RedisClient> => {
  const client = createRedisClient();
  
  if (!client.isOpen) {
    await client.connect();
  }
  
  return client;
};

export const disconnectRedis = async (): Promise<void> => {
  if (redisClient && redisClient.isOpen) {
    await redisClient.disconnect();
    redisClient = null;
  }
};

export const getRedisClient = (): RedisClient => {
  if (!redisClient) {
    throw new Error('Redis client not initialized. Call createRedisClient() first.');
  }
  return redisClient;
};

// Session management utilities
export const sessionUtils = {
  // Store session data
  setSession: async (sessionId: string, data: Record<string, unknown>, ttlSeconds = 86400): Promise<void> => {
    const client = getRedisClient();
    await client.setEx(`session:${sessionId}`, ttlSeconds, JSON.stringify(data));
  },

  // Get session data
  getSession: async (sessionId: string): Promise<Record<string, unknown> | null> => {
    const client = getRedisClient();
    const data = await client.get(`session:${sessionId}`);
    return data ? JSON.parse(data) : null;
  },

  // Delete session
  deleteSession: async (sessionId: string): Promise<void> => {
    const client = getRedisClient();
    await client.del(`session:${sessionId}`);
  },

  // Extend session TTL
  extendSession: async (sessionId: string, ttlSeconds = 86400): Promise<void> => {
    const client = getRedisClient();
    await client.expire(`session:${sessionId}`, ttlSeconds);
  },

  // Check if session exists
  sessionExists: async (sessionId: string): Promise<boolean> => {
    const client = getRedisClient();
    const exists = await client.exists(`session:${sessionId}`);
    return exists === 1;
  },
};