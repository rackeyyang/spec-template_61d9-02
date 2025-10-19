import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { sessionUtils } from '../config/redis';
import { logger } from '../utils/logger';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    sessionId: string;
  };
}

export interface JWTPayload {
  userId: string;
  email: string;
  sessionId: string;
  iat?: number;
  exp?: number;
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

export const generateToken = (payload: Omit<JWTPayload, 'iat' | 'exp'>): string => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
};

export const verifyToken = (token: string): JWTPayload => {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid token');
    }
    throw new Error('Token verification failed');
  }
};

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Access token required',
        code: 'MISSING_TOKEN',
      });
      return;
    }

    // Verify JWT token
    const decoded = verifyToken(token);

    // Check if session exists in Redis
    const sessionExists = await sessionUtils.sessionExists(decoded.sessionId);
    if (!sessionExists) {
      res.status(401).json({
        success: false,
        error: 'Session expired or invalid',
        code: 'INVALID_SESSION',
      });
      return;
    }

    // Get session data from Redis
    const sessionData = await sessionUtils.getSession(decoded.sessionId);
    if (!sessionData || sessionData.userId !== decoded.userId) {
      res.status(401).json({
        success: false,
        error: 'Session data mismatch',
        code: 'SESSION_MISMATCH',
      });
      return;
    }

    // Extend session TTL on successful authentication
    await sessionUtils.extendSession(decoded.sessionId);

    // Attach user info to request
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      sessionId: decoded.sessionId,
    };

    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    
    if (error instanceof Error) {
      if (error.message === 'Token expired') {
        res.status(401).json({
          success: false,
          error: 'Token expired',
          code: 'TOKEN_EXPIRED',
        });
        return;
      }
      
      if (error.message === 'Invalid token') {
        res.status(401).json({
          success: false,
          error: 'Invalid token',
          code: 'INVALID_TOKEN',
        });
        return;
      }
    }

    res.status(401).json({
      success: false,
      error: 'Authentication failed',
      code: 'AUTH_FAILED',
    });
  }
};

export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      // No token provided, continue without authentication
      next();
      return;
    }

    // Try to authenticate, but don't fail if it doesn't work
    const decoded = verifyToken(token);
    const sessionExists = await sessionUtils.sessionExists(decoded.sessionId);
    
    if (sessionExists) {
      const sessionData = await sessionUtils.getSession(decoded.sessionId);
      if (sessionData && sessionData.userId === decoded.userId) {
        req.user = {
          id: decoded.userId,
          email: decoded.email,
          sessionId: decoded.sessionId,
        };
        await sessionUtils.extendSession(decoded.sessionId);
      }
    }

    next();
  } catch (error) {
    // Log the error but continue without authentication
    logger.warn('Optional authentication failed:', error);
    next();
  }
};

export const requireAuth = authenticateToken;