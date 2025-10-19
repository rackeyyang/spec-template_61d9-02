import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { getPrismaClient } from '../config/database';
import { sessionUtils } from '../config/redis';
import { generateToken } from '../middleware/auth';
import { UserModel, CreateUserData, LoginData, SafeUser } from '../models/user';
import { UnauthorizedError, ConflictError, NotFoundError } from '../middleware/error';
import { logger } from '../utils/logger';

export interface AuthResponse {
  user: SafeUser;
  token: string;
  sessionId: string;
}

export interface SessionData {
  userId: string;
  email: string;
  username?: string | null;
  loginTime: string;
}

export class AuthService {
  private prisma = getPrismaClient();

  /**
   * Register a new user
   */
  async register(userData: CreateUserData): Promise<AuthResponse> {
    // Validate input data
    UserModel.validateUserData(userData);

    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: userData.email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    // Hash password
    const passwordHash = await this.hashPassword(userData.password);

    // Generate username if not provided
    const username = userData.username || UserModel.generateUsername(userData.email);

    try {
      // Create user
      const user = await this.prisma.user.create({
        data: {
          email: userData.email.toLowerCase(),
          passwordHash,
          username,
          emailVerified: false,
        },
      });

      logger.info('User registered successfully', { userId: user.id, email: user.email });

      // Create session and generate token
      const session = await this.createUserSession(UserModel.sanitizeUser(user));

      return {
        user: UserModel.sanitizeUser(user),
        token: session.token,
        sessionId: session.sessionId,
      };
    } catch (error) {
      logger.error('User registration failed', { error, email: userData.email });
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(loginData: LoginData): Promise<AuthResponse> {
    // Validate input data
    UserModel.validateLoginData(loginData);

    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email: loginData.email.toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await this.verifyPassword(loginData.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    try {
      // Update last login time
      const updatedUser = await this.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      logger.info('User logged in successfully', { userId: user.id, email: user.email });

      // Create session and generate token
      const session = await this.createUserSession(UserModel.sanitizeUser(updatedUser));

      return {
        user: UserModel.sanitizeUser(updatedUser),
        token: session.token,
        sessionId: session.sessionId,
      };
    } catch (error) {
      logger.error('User login failed', { error, email: loginData.email });
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout(sessionId: string): Promise<void> {
    try {
      await this.destroySession(sessionId);
      logger.info('User logged out successfully', { sessionId });
    } catch (error) {
      logger.error('Logout failed', { error, sessionId });
      throw error;
    }
  }

  /**
   * Get user profile by session
   */
  async getProfile(sessionId: string): Promise<SafeUser> {
    const sessionData = await this.validateSession(sessionId);
    
    const user = await this.prisma.user.findUnique({
      where: { id: sessionData.userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return UserModel.sanitizeUser(user);
  }

  /**
   * Hash password using bcrypt
   */
  async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }

  /**
   * Verify password against hash
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Generate unique session ID
   */
  generateSessionId(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Create user session
   */
  async createUserSession(user: SafeUser): Promise<{ sessionId: string; token: string }> {
    const sessionId = this.generateSessionId();
    
    const sessionData: SessionData = {
      userId: user.id,
      email: user.email,
      username: user.username,
      loginTime: new Date().toISOString(),
    };

    // Store session in Redis (24 hours TTL)
    await sessionUtils.setSession(sessionId, sessionData, 86400);

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      sessionId,
    });

    return { sessionId, token };
  }

  /**
   * Validate session
   */
  async validateSession(sessionId: string): Promise<SessionData> {
    const sessionData = await sessionUtils.getSession(sessionId);
    
    if (!sessionData) {
      throw new UnauthorizedError('Session not found or expired');
    }

    // Extend session TTL
    await sessionUtils.extendSession(sessionId);

    return sessionData as SessionData;
  }

  /**
   * Destroy session
   */
  async destroySession(sessionId: string): Promise<void> {
    try {
      await sessionUtils.deleteSession(sessionId);
    } catch (error) {
      // Log error but don't throw - logout should always succeed
      logger.warn('Failed to destroy session', { error, sessionId });
    }
  }

  /**
   * Refresh user session
   */
  async refreshSession(sessionId: string): Promise<{ token: string }> {
    const sessionData = await this.validateSession(sessionId);
    
    // Generate new JWT token with same session ID
    const token = generateToken({
      userId: sessionData.userId,
      email: sessionData.email,
      sessionId,
    });

    return { token };
  }
}