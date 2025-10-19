import { z } from 'zod';

// Profile update validation schema
export const profileUpdateSchema = z.object({
  username: z.string()
    .min(3, 'Username must be at least 3 characters long')
    .max(30, 'Username must not exceed 30 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens')
    .optional(),
  
  email: z.string()
    .email('Invalid email format')
    .max(255, 'Email must not exceed 255 characters')
    .optional(),
  
  avatarUrl: z.string()
    .url('Invalid avatar URL format')
    .max(500, 'Avatar URL must not exceed 500 characters')
    .optional()
    .or(z.literal('')), // Allow empty string to clear avatar
});

// User preferences validation schema
export const userPreferencesSchema = z.object({
  notificationsEnabled: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  
  // Audio preferences
  autoPlay: z.boolean().optional(),
  playbackSpeed: z.number()
    .min(0.25, 'Playback speed must be at least 0.25x')
    .max(3.0, 'Playback speed must not exceed 3.0x')
    .optional(),
  
  // UI preferences
  theme: z.enum(['light', 'dark', 'auto']).optional(),
  language: z.string()
    .regex(/^[a-z]{2}(-[A-Z]{2})?$/, 'Invalid language code format')
    .optional(),
  
  // Privacy preferences
  profileVisibility: z.enum(['public', 'private', 'friends']).optional(),
  showListenHistory: z.boolean().optional(),
  showFavorites: z.boolean().optional(),
  
  // Content preferences
  explicitContent: z.boolean().optional(),
  recommendationsEnabled: z.boolean().optional(),
});

// Password change validation schema
export const passwordChangeSchema = z.object({
  currentPassword: z.string()
    .min(1, 'Current password is required'),
  
  newPassword: z.string()
    .min(8, 'New password must be at least 8 characters long')
    .max(128, 'New password must not exceed 128 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'New password must contain at least one lowercase letter, one uppercase letter, and one number'),
  
  confirmPassword: z.string()
    .min(1, 'Password confirmation is required'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'New password and confirmation do not match',
  path: ['confirmPassword'],
});

// Account deletion validation schema
export const accountDeletionSchema = z.object({
  password: z.string()
    .min(1, 'Password is required to delete account'),
  
  confirmation: z.literal('DELETE_MY_ACCOUNT', {
    errorMap: () => ({ message: 'You must type "DELETE_MY_ACCOUNT" to confirm deletion' }),
  }),
  
  reason: z.string()
    .max(500, 'Reason must not exceed 500 characters')
    .optional(),
});

// Profile visibility validation
export const profileVisibilitySchema = z.object({
  visibility: z.enum(['public', 'private', 'friends'], {
    errorMap: () => ({ message: 'Visibility must be public, private, or friends' }),
  }),
  
  showEmail: z.boolean().optional(),
  showJoinDate: z.boolean().optional(),
  showListenStats: z.boolean().optional(),
  showSubscriptions: z.boolean().optional(),
  showFavorites: z.boolean().optional(),
});

// Types
export interface ProfileUpdateData {
  username?: string;
  email?: string;
  avatarUrl?: string;
}

export interface UserPreferences {
  notificationsEnabled?: boolean;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  autoPlay?: boolean;
  playbackSpeed?: number;
  theme?: 'light' | 'dark' | 'auto';
  language?: string;
  profileVisibility?: 'public' | 'private' | 'friends';
  showListenHistory?: boolean;
  showFavorites?: boolean;
  explicitContent?: boolean;
  recommendationsEnabled?: boolean;
}

export interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface AccountDeletionData {
  password: string;
  confirmation: string;
  reason?: string;
}

export interface ProfileVisibilityData {
  visibility: 'public' | 'private' | 'friends';
  showEmail?: boolean;
  showJoinDate?: boolean;
  showListenStats?: boolean;
  showSubscriptions?: boolean;
  showFavorites?: boolean;
}

// Validation functions
export function validateProfileUpdate(data: any): ProfileUpdateData {
  const result = profileUpdateSchema.safeParse(data);
  
  if (!result.success) {
    const firstError = result.error.errors[0];
    throw new Error(firstError.message);
  }
  
  // Handle empty string avatar URL
  const validatedData = result.data;
  if (validatedData.avatarUrl === '') {
    validatedData.avatarUrl = undefined;
  }
  
  return validatedData;
}

export function validateUserPreferences(data: any): UserPreferences {
  const result = userPreferencesSchema.safeParse(data);
  
  if (!result.success) {
    const firstError = result.error.errors[0];
    throw new Error(firstError.message);
  }
  
  return result.data;
}

export function validatePasswordChange(data: any): PasswordChangeData {
  const result = passwordChangeSchema.safeParse(data);
  
  if (!result.success) {
    const firstError = result.error.errors[0];
    throw new Error(firstError.message);
  }
  
  return result.data;
}

export function validateAccountDeletion(data: any): AccountDeletionData {
  const result = accountDeletionSchema.safeParse(data);
  
  if (!result.success) {
    const firstError = result.error.errors[0];
    throw new Error(firstError.message);
  }
  
  return result.data;
}

export function validateProfileVisibility(data: any): ProfileVisibilityData {
  const result = profileVisibilitySchema.safeParse(data);
  
  if (!result.success) {
    const firstError = result.error.errors[0];
    throw new Error(firstError.message);
  }
  
  return result.data;
}

// Sanitization functions
export function sanitizeProfileData(data: any): ProfileUpdateData {
  const sanitized: ProfileUpdateData = {};
  
  if (data.username !== undefined) {
    sanitized.username = typeof data.username === 'string' ? data.username.trim() : undefined;
  }
  
  if (data.email !== undefined) {
    sanitized.email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : undefined;
  }
  
  if (data.avatarUrl !== undefined) {
    sanitized.avatarUrl = typeof data.avatarUrl === 'string' ? data.avatarUrl.trim() : undefined;
    if (sanitized.avatarUrl === '') {
      sanitized.avatarUrl = undefined;
    }
  }
  
  return sanitized;
}

export function sanitizeUserPreferences(data: any): UserPreferences {
  const sanitized: UserPreferences = {};
  
  // Boolean preferences
  const booleanFields = [
    'notificationsEnabled', 'emailNotifications', 'pushNotifications',
    'autoPlay', 'showListenHistory', 'showFavorites', 'explicitContent',
    'recommendationsEnabled'
  ];
  
  booleanFields.forEach(field => {
    if (data[field] !== undefined) {
      sanitized[field as keyof UserPreferences] = Boolean(data[field]);
    }
  });
  
  // Number preferences
  if (data.playbackSpeed !== undefined) {
    const speed = parseFloat(data.playbackSpeed);
    if (!isNaN(speed)) {
      sanitized.playbackSpeed = Math.max(0.25, Math.min(3.0, speed));
    }
  }
  
  // String preferences
  if (data.theme !== undefined && ['light', 'dark', 'auto'].includes(data.theme)) {
    sanitized.theme = data.theme;
  }
  
  if (data.language !== undefined && typeof data.language === 'string') {
    sanitized.language = data.language.trim();
  }
  
  if (data.profileVisibility !== undefined && ['public', 'private', 'friends'].includes(data.profileVisibility)) {
    sanitized.profileVisibility = data.profileVisibility;
  }
  
  return sanitized;
}

// Helper functions
export function isValidUsername(username: string): boolean {
  if (typeof username !== 'string') return false;
  if (username.length < 3 || username.length > 30) return false;
  return /^[a-zA-Z0-9_-]+$/.test(username);
}

export function isValidEmail(email: string): boolean {
  if (typeof email !== 'string') return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function isValidAvatarUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  try {
    const parsedUrl = new URL(url);
    return ['http:', 'https:'].includes(parsedUrl.protocol);
  } catch {
    return false;
  }
}

export function isStrongPassword(password: string): boolean {
  if (typeof password !== 'string') return false;
  if (password.length < 8) return false;
  
  const hasLowercase = /[a-z]/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  
  return hasLowercase && hasUppercase && hasNumber;
}

// Profile completeness checker
export function calculateProfileCompleteness(user: {
  username?: string | null;
  avatarUrl?: string | null;
  emailVerified: boolean;
}): {
  percentage: number;
  missingFields: string[];
} {
  const fields = [
    { name: 'username', value: user.username, weight: 25 },
    { name: 'avatar', value: user.avatarUrl, weight: 25 },
    { name: 'emailVerified', value: user.emailVerified, weight: 50 },
  ];
  
  let completedWeight = 0;
  const missingFields: string[] = [];
  
  fields.forEach(field => {
    if (field.name === 'emailVerified') {
      if (field.value) {
        completedWeight += field.weight;
      } else {
        missingFields.push('Email verification');
      }
    } else {
      if (field.value) {
        completedWeight += field.weight;
      } else {
        missingFields.push(field.name === 'username' ? 'Username' : 'Profile picture');
      }
    }
  });
  
  return {
    percentage: completedWeight,
    missingFields,
  };
}