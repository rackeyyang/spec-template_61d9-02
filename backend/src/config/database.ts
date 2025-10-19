import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

let prisma: PrismaClient | null = null;

export const createPrismaClient = (): PrismaClient => {
  if (prisma) {
    return prisma;
  }

  const isDevelopment = process.env.NODE_ENV === 'development';

  prisma = new PrismaClient({
    log: isDevelopment 
      ? ['query', 'info', 'warn', 'error']
      : ['warn', 'error'],
    errorFormat: 'pretty',
  });

  // Add middleware for logging
  prisma.$use(async (params, next) => {
    const before = Date.now();
    const result = await next(params);
    const after = Date.now();
    
    logger.debug(`Query ${params.model}.${params.action} took ${after - before}ms`);
    
    return result;
  });

  return prisma;
};

export const connectDatabase = async (): Promise<PrismaClient> => {
  const client = createPrismaClient();
  
  try {
    // Test the connection
    await client.$connect();
    logger.info('Database connected successfully');
    
    // Run migrations in development
    if (process.env.NODE_ENV === 'development') {
      logger.info('Running database migrations...');
      // Note: In production, migrations should be run separately
    }
    
    return client;
  } catch (error) {
    logger.error('Failed to connect to database:', error);
    throw error;
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  if (prisma) {
    await prisma.$disconnect();
    prisma = null;
    logger.info('Database disconnected');
  }
};

export const getPrismaClient = (): PrismaClient => {
  if (!prisma) {
    throw new Error('Prisma client not initialized. Call createPrismaClient() first.');
  }
  return prisma;
};

// Health check function
export const checkDatabaseHealth = async (): Promise<boolean> => {
  try {
    const client = getPrismaClient();
    await client.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    logger.error('Database health check failed:', error);
    return false;
  }
};

// Transaction helper
export const withTransaction = async <T>(
  callback: (tx: PrismaClient) => Promise<T>
): Promise<T> => {
  const client = getPrismaClient();
  return client.$transaction(callback);
};