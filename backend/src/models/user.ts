import { User } from '@prisma/client';
import { ValidationError } from '../middleware/error';

export interface CreateUserData {
  email: string;
  password: string;
  username?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface SafeUser {
  id: string;
  email: string;
  username?: string | null;
  avatarUrl?: string | null;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date | null;
}

export class UserModel {
  /**
   * Validate user registration data
   */
  static validateUserData(data: any): asserts data is CreateUserData {
    const errors: Record<string, string> = {};

    // Email validation
    if (!data.email) {
      errors.email = 'Email is required';
    } else if (!this.isValidEmail(data.email)) {
      errors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (!data.password) {
      errors.password = 'Password is required';
    } else if (data.password.length < 8) {
      errors.password = 'Password must be at least 8 characters long';
    } else if (data.password.length > 128) {
      errors.password = 'Password must not exceed 128 characters';
    }

    // Username validation (optional)
    if (data.username !== undefined) {
      if (typeof data.username !== 'string') {
        errors.username = 'Username must be a string';
      } else if (data.username.length < 3) {
        errors.username = 'Username must be at least 3 characters long';
      } else if (data.username.length > 30) {
        errors.username = 'Username must not exceed 30 characters';
      } else if (!this.isValidUsername(data.username)) {
        errors.username = 'Username can only contain letters, numbers, hyphens, and underscores';
      }
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError('Validation failed', errors);
    }
  }

  /**
   * Validate user login data
   */
  static validateLoginData(data: any): asserts data is LoginData {
    const errors: Record<string, string> = {};

    if (!data.email) {
      errors.email = 'Email is required';
    } else if (!this.isValidEmail(data.email)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!data.password) {
      errors.password = 'Password is required';
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError('Validation failed', errors);
    }
  }

  /**
   * Remove sensitive fields from user object
   */
  static sanitizeUser(user: User): SafeUser {
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  /**
   * Generate username from email
   */
  static generateUsername(email: string): string {
    const localPart = email.split('@')[0];
    // Remove plus addressing (e.g., john.doe+test@example.com -> john.doe)
    const cleanLocalPart = localPart.split('+')[0];
    // Truncate to 30 characters max
    return cleanLocalPart.substring(0, 30);
  }

  /**
   * Validate email format
   */
  private static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate username format
   */
  private static isValidUsername(username: string): boolean {
    const usernameRegex = /^[a-zA-Z0-9_-]+$/;
    return usernameRegex.test(username);
  }

  /**
   * Calculate password strength
   */
  static calculatePasswordStrength(password: string): {
    score: number;
    level: 'weak' | 'medium' | 'strong';
    feedback: string[];
  } {
    let score = 0;
    const feedback: string[] = [];

    // Length check
    if (password.length >= 8) {
      score += 1;
    } else {
      feedback.push('Use at least 8 characters');
    }

    if (password.length >= 12) {
      score += 1;
    }

    // Character variety checks
    if (/[a-z]/.test(password)) {
      score += 1;
    } else {
      feedback.push('Include lowercase letters');
    }

    if (/[A-Z]/.test(password)) {
      score += 1;
    } else {
      feedback.push('Include uppercase letters');
    }

    if (/[0-9]/.test(password)) {
      score += 1;
    } else {
      feedback.push('Include numbers');
    }

    if (/[^a-zA-Z0-9]/.test(password)) {
      score += 1;
    } else {
      feedback.push('Include special characters');
    }

    // Common patterns check
    if (!/(.)\1{2,}/.test(password)) {
      score += 1;
    } else {
      feedback.push('Avoid repeated characters');
    }

    let level: 'weak' | 'medium' | 'strong';
    if (score <= 2) {
      level = 'weak';
    } else if (score <= 4) {
      level = 'medium';
    } else {
      level = 'strong';
    }

    return { score, level, feedback };
  }
}