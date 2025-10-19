import express from 'express';
import helmet from 'helmet';
import { corsMiddleware, corsErrorHandler } from './middleware/cors';
import { errorHandler } from './middleware/error';
import { logger } from './utils/logger';
import { connectDatabase } from './config/database';
import { connectRedis } from './config/redis';

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS middleware
app.use(corsMiddleware);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString(),
  });
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API routes
import authRoutes from './api/auth';
import userRoutes from './api/users';
import channelRoutes from './api/channels';
import episodeRoutes from './api/episodes';
import searchRoutes from './api/search';
import profileRoutes from './api/profile';
import listenHistoryRoutes from './api/listen-history';
import subscriptionRoutes from './api/subscriptions';
import favoriteRoutes from './api/favorites';

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/channels', channelRoutes);
app.use('/api/episodes', episodeRoutes);
app.use('/api/search', searchRoutes);
app.use('/api', profileRoutes);
app.use('/api', listenHistoryRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/favorites', favoriteRoutes);

// 404 handler for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.originalUrl}`,
    code: 'ROUTE_NOT_FOUND',
  });
});

// CORS error handler
app.use(corsErrorHandler);

// Global error handler (must be last)
app.use(errorHandler);

export const createServer = async (): Promise<express.Application> => {
  try {
    // Initialize database connection
    await connectDatabase();
    logger.info('Database connected successfully');

    // Initialize Redis connection
    await connectRedis();
    logger.info('Redis connected successfully');

    return app;
  } catch (error) {
    logger.error('Failed to initialize server:', error);
    throw error;
  }
};

export default app;