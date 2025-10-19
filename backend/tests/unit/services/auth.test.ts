import { AuthService } from '../../../src/services/auth';
import { UnauthorizedError, ConflictError } from '../../../src/middleware/error';
import bcrypt from 'bcryptjs';

// Mock dependencies
jest.mock('bcryptjs');
jest.mock('../../../src/config/database');
jest.mock('../../../src/config/redis');

const mockBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = new AuthService();
    jest.clearAllMocks();
  });

  describe('hashPassword', () => {
    it('should hash password with bcrypt', async () => {
      const password = 'password123';
      const hashedPassword = 'hashed-password';

      mockBcrypt.hash.mockResolvedValue(hashedPassword);

      const result = await authService.hashPassword(password);

      expect(mockBcrypt.hash).toHaveBeenCalledWith(password, 12);
      expect(result).toBe(hashedPassword);
    });

    it('should throw error if hashing fails', async () => {
      const password = 'password123';

      mockBcrypt.hash.mockRejectedValue(new Error('Hashing failed'));

      await expect(authService.hashPassword(password)).rejects.toThrow('Hashing failed');
    });
  });

  describe('verifyPassword', () => {
    it('should return true for correct password', async () => {
      const password = 'password123';
      const hashedPassword = 'hashed-password';

      mockBcrypt.compare.mockResolvedValue(true);

      const result = await authService.verifyPassword(password, hashedPassword);

      expect(mockBcrypt.compare).toHaveBeenCalledWith(password, hashedPassword);
      expect(result).toBe(true);
    });

    it('should return false for incorrect password', async () => {
      const password = 'wrongpassword';
      const hashedPassword = 'hashed-password';

      mockBcrypt.compare.mockResolvedValue(false);

      const result = await authService.verifyPassword(password, hashedPassword);

      expect(mockBcrypt.compare).toHaveBeenCalledWith(password, hashedPassword);
      expect(result).toBe(false);
    });

    it('should throw error if comparison fails', async () => {
      const password = 'password123';
      const hashedPassword = 'hashed-password';

      mockBcrypt.compare.mockRejectedValue(new Error('Comparison failed'));

      await expect(authService.verifyPassword(password, hashedPassword)).rejects.toThrow('Comparison failed');
    });
  });

  describe('generateSessionId', () => {
    it('should generate a unique session ID', () => {
      const sessionId1 = authService.generateSessionId();
      const sessionId2 = authService.generateSessionId();

      expect(sessionId1).toBeTruthy();
      expect(sessionId2).toBeTruthy();
      expect(sessionId1).not.toBe(sessionId2);
      expect(typeof sessionId1).toBe('string');
      expect(sessionId1.length).toBeGreaterThan(10);
    });
  });

  describe('createUserSession', () => {
    it('should create session with user data', async () => {
      const user = {
        id: 'user-1',
        email: 'test@example.com',
        username: 'testuser',
      };

      const sessionId = 'session-123';
      jest.spyOn(authService, 'generateSessionId').mockReturnValue(sessionId);

      // Mock sessionUtils
      const mockSessionUtils = {
        setSession: jest.fn().mockResolvedValue(undefined),
      };
      (authService as any).sessionUtils = mockSessionUtils;

      const result = await authService.createUserSession(user);

      expect(result.sessionId).toBe(sessionId);
      expect(result.token).toBeTruthy();
      expect(mockSessionUtils.setSession).toHaveBeenCalledWith(
        sessionId,
        {
          userId: user.id,
          email: user.email,
          username: user.username,
          loginTime: expect.any(String),
        },
        86400
      );
    });
  });

  describe('validateSession', () => {
    it('should validate existing session', async () => {
      const sessionId = 'session-123';
      const sessionData = {
        userId: 'user-1',
        email: 'test@example.com',
        username: 'testuser',
        loginTime: new Date().toISOString(),
      };

      // Mock sessionUtils
      const mockSessionUtils = {
        getSession: jest.fn().mockResolvedValue(sessionData),
        extendSession: jest.fn().mockResolvedValue(undefined),
      };
      (authService as any).sessionUtils = mockSessionUtils;

      const result = await authService.validateSession(sessionId);

      expect(result).toEqual(sessionData);
      expect(mockSessionUtils.getSession).toHaveBeenCalledWith(sessionId);
      expect(mockSessionUtils.extendSession).toHaveBeenCalledWith(sessionId);
    });

    it('should throw error for non-existent session', async () => {
      const sessionId = 'invalid-session';

      // Mock sessionUtils
      const mockSessionUtils = {
        getSession: jest.fn().mockResolvedValue(null),
      };
      (authService as any).sessionUtils = mockSessionUtils;

      await expect(authService.validateSession(sessionId)).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('destroySession', () => {
    it('should destroy session successfully', async () => {
      const sessionId = 'session-123';

      // Mock sessionUtils
      const mockSessionUtils = {
        deleteSession: jest.fn().mockResolvedValue(undefined),
      };
      (authService as any).sessionUtils = mockSessionUtils;

      await authService.destroySession(sessionId);

      expect(mockSessionUtils.deleteSession).toHaveBeenCalledWith(sessionId);
    });

    it('should handle session destruction errors gracefully', async () => {
      const sessionId = 'session-123';

      // Mock sessionUtils
      const mockSessionUtils = {
        deleteSession: jest.fn().mockRejectedValue(new Error('Redis error')),
      };
      (authService as any).sessionUtils = mockSessionUtils;

      // Should not throw error
      await expect(authService.destroySession(sessionId)).resolves.toBeUndefined();
    });
  });
});