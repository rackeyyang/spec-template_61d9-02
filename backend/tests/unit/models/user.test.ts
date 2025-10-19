import { UserModel } from '../../../src/models/user';
import { ValidationError } from '../../../src/middleware/error';

describe('User Model', () => {
  describe('validateUserData', () => {
    it('should validate correct user data', () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        username: 'testuser',
      };

      expect(() => UserModel.validateUserData(userData)).not.toThrow();
    });

    it('should reject invalid email format', () => {
      const userData = {
        email: 'invalid-email',
        password: 'password123',
        username: 'testuser',
      };

      expect(() => UserModel.validateUserData(userData)).toThrow(ValidationError);
    });

    it('should reject short password', () => {
      const userData = {
        email: 'test@example.com',
        password: '123',
        username: 'testuser',
      };

      expect(() => UserModel.validateUserData(userData)).toThrow(ValidationError);
    });

    it('should reject long username', () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        username: 'a'.repeat(31), // 31 characters
      };

      expect(() => UserModel.validateUserData(userData)).toThrow(ValidationError);
    });

    it('should allow optional username', () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
      };

      expect(() => UserModel.validateUserData(userData)).not.toThrow();
    });
  });

  describe('validateLoginData', () => {
    it('should validate correct login data', () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123',
      };

      expect(() => UserModel.validateLoginData(loginData)).not.toThrow();
    });

    it('should reject missing email', () => {
      const loginData = {
        password: 'password123',
      };

      expect(() => UserModel.validateLoginData(loginData as any)).toThrow(ValidationError);
    });

    it('should reject missing password', () => {
      const loginData = {
        email: 'test@example.com',
      };

      expect(() => UserModel.validateLoginData(loginData as any)).toThrow(ValidationError);
    });
  });

  describe('sanitizeUser', () => {
    it('should remove sensitive fields from user object', () => {
      const user = {
        id: '1',
        email: 'test@example.com',
        passwordHash: 'hashed-password',
        username: 'testuser',
        avatarUrl: null,
        emailVerified: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastLoginAt: null,
      };

      const sanitized = UserModel.sanitizeUser(user);

      expect(sanitized).not.toHaveProperty('passwordHash');
      expect(sanitized).toHaveProperty('id');
      expect(sanitized).toHaveProperty('email');
      expect(sanitized).toHaveProperty('username');
    });

    it('should handle user object without sensitive fields', () => {
      const user = {
        id: '1',
        email: 'test@example.com',
        username: 'testuser',
        emailVerified: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const sanitized = UserModel.sanitizeUser(user);

      expect(sanitized).toEqual(user);
    });
  });

  describe('generateUsername', () => {
    it('should generate username from email', () => {
      const email = 'john.doe@example.com';
      const username = UserModel.generateUsername(email);

      expect(username).toBe('john.doe');
      expect(username.length).toBeLessThanOrEqual(30);
    });

    it('should handle email with plus sign', () => {
      const email = 'john.doe+test@example.com';
      const username = UserModel.generateUsername(email);

      expect(username).toBe('john.doe');
    });

    it('should truncate long usernames', () => {
      const email = 'verylongusernamethatexceedsthirtychars@example.com';
      const username = UserModel.generateUsername(email);

      expect(username.length).toBeLessThanOrEqual(30);
    });

    it('should handle special characters', () => {
      const email = 'user-name_123@example.com';
      const username = UserModel.generateUsername(email);

      expect(username).toBe('user-name_123');
    });
  });
});