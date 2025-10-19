import { z } from 'zod';

// Subscription data validation schema
export const SubscriptionSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  channelId: z.string().min(1, 'Channel ID is required'),
  notifications: z.boolean().default(true),
});

// Update subscription data validation schema
export const UpdateSubscriptionSchema = z.object({
  notifications: z.boolean().optional(),
});

// TypeScript types
export type Subscription = z.infer<typeof SubscriptionSchema>;
export type UpdateSubscription = z.infer<typeof UpdateSubscriptionSchema>;

// Validation functions
export const validateSubscriptionData = (data: any): Subscription => {
  return SubscriptionSchema.parse(data);
};

export const validateUpdateSubscriptionData = (data: any): UpdateSubscription => {
  return UpdateSubscriptionSchema.parse(data);
};

// Subscription model interface for database operations
export interface SubscriptionModel {
  id: string;
  userId: string;
  channelId: string;
  notifications: boolean;
  subscribedAt: Date;
  updatedAt: Date;
}

// Subscription with channel details for API responses
export interface SubscriptionWithChannel extends SubscriptionModel {
  channel: {
    id: string;
    title: string;
    description: string;
    imageUrl: string;
    category: string;
    language: string;
    isActive: boolean;
  };
}

// Subscription statistics
export interface SubscriptionStats {
  totalSubscriptions: number;
  activeSubscriptions: number;
  subscriptionsThisMonth: number;
  topCategories: Array<{
    category: string;
    count: number;
  }>;
}

// Utility functions
export const formatSubscriptionForAPI = (subscription: SubscriptionModel): any => {
  return {
    id: subscription.id,
    userId: subscription.userId,
    channelId: subscription.channelId,
    notifications: subscription.notifications,
    subscribedAt: subscription.subscribedAt.toISOString(),
    updatedAt: subscription.updatedAt.toISOString(),
  };
};

export const formatSubscriptionWithChannelForAPI = (subscription: SubscriptionWithChannel): any => {
  return {
    id: subscription.id,
    userId: subscription.userId,
    channelId: subscription.channelId,
    notifications: subscription.notifications,
    subscribedAt: subscription.subscribedAt.toISOString(),
    updatedAt: subscription.updatedAt.toISOString(),
    channel: {
      id: subscription.channel.id,
      title: subscription.channel.title,
      description: subscription.channel.description,
      imageUrl: subscription.channel.imageUrl,
      category: subscription.channel.category,
      language: subscription.channel.language,
      isActive: subscription.channel.isActive,
    },
  };
};

// Subscription notification preferences
export interface NotificationPreferences {
  newEpisodes: boolean;
  channelUpdates: boolean;
  recommendations: boolean;
  weeklyDigest: boolean;
}

export const NotificationPreferencesSchema = z.object({
  newEpisodes: z.boolean().default(true),
  channelUpdates: z.boolean().default(true),
  recommendations: z.boolean().default(false),
  weeklyDigest: z.boolean().default(true),
});

export const validateNotificationPreferences = (data: any): NotificationPreferences => {
  return NotificationPreferencesSchema.parse(data);
};

// Subscription filter options
export interface SubscriptionFilters {
  category?: string;
  language?: string;
  isActive?: boolean;
  notifications?: boolean;
  subscribedAfter?: Date;
  subscribedBefore?: Date;
}

export const SubscriptionFiltersSchema = z.object({
  category: z.string().optional(),
  language: z.string().optional(),
  isActive: z.boolean().optional(),
  notifications: z.boolean().optional(),
  subscribedAfter: z.date().optional(),
  subscribedBefore: z.date().optional(),
});

export const validateSubscriptionFilters = (data: any): SubscriptionFilters => {
  return SubscriptionFiltersSchema.parse(data);
};

// Subscription sort options
export type SubscriptionSortField = 'subscribedAt' | 'title' | 'category' | 'updatedAt';
export type SortOrder = 'asc' | 'desc';

export interface SubscriptionSort {
  field: SubscriptionSortField;
  order: SortOrder;
}

export const SubscriptionSortSchema = z.object({
  field: z.enum(['subscribedAt', 'title', 'category', 'updatedAt']).default('subscribedAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const validateSubscriptionSort = (data: any): SubscriptionSort => {
  return SubscriptionSortSchema.parse(data);
};

// Bulk subscription operations
export interface BulkSubscriptionOperation {
  channelIds: string[];
  notifications?: boolean;
}

export const BulkSubscriptionOperationSchema = z.object({
  channelIds: z.array(z.string().min(1)).min(1, 'At least one channel ID is required').max(50, 'Maximum 50 channels allowed'),
  notifications: z.boolean().optional().default(true),
});

export const validateBulkSubscriptionOperation = (data: any): BulkSubscriptionOperation => {
  return BulkSubscriptionOperationSchema.parse(data);
};

// Subscription export format
export interface SubscriptionExport {
  subscriptions: Array<{
    channelTitle: string;
    channelDescription: string;
    category: string;
    subscribedAt: string;
    notifications: boolean;
  }>;
  exportedAt: string;
  totalCount: number;
}

// Error types
export class SubscriptionError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'SubscriptionError';
  }
}

export class SubscriptionNotFoundError extends SubscriptionError {
  constructor() {
    super('Subscription not found', 'SUBSCRIPTION_NOT_FOUND');
  }
}

export class ChannelNotFoundError extends SubscriptionError {
  constructor() {
    super('Channel not found', 'CHANNEL_NOT_FOUND');
  }
}

export class ChannelInactiveError extends SubscriptionError {
  constructor() {
    super('Channel is not active', 'CHANNEL_INACTIVE');
  }
}

export class DuplicateSubscriptionError extends SubscriptionError {
  constructor() {
    super('User is already subscribed to this channel', 'DUPLICATE_SUBSCRIPTION');
  }
}

export class SubscriptionAccessDeniedError extends SubscriptionError {
  constructor() {
    super('Access denied to this subscription', 'ACCESS_DENIED');
  }
}

// Constants
export const SUBSCRIPTION_CONSTANTS = {
  MAX_SUBSCRIPTIONS_PER_USER: 1000,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  BULK_OPERATION_LIMIT: 50,
} as const;