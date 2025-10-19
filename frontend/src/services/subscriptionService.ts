import { ApiResponse } from '../types/api';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export interface Subscription {
  id: string;
  userId: string;
  channelId: string;
  notifications: boolean;
  subscribedAt: string;
  updatedAt: string;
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

export interface SubscriptionStats {
  totalSubscriptions: number;
  activeSubscriptions: number;
  subscriptionsThisMonth: number;
  topCategories: Array<{
    category: string;
    count: number;
  }>;
}

export interface SubscriptionActivity {
  type: string;
  episodeId: string;
  episodeTitle: string;
  channelId: string;
  channelTitle: string;
  channelImage: string;
  publishedAt: string;
  duration: number;
}

export interface CreateSubscriptionData {
  channelId: string;
  notifications?: boolean;
}

export interface UpdateSubscriptionData {
  notifications?: boolean;
}

export interface SubscriptionFilters {
  category?: string;
  language?: string;
  isActive?: boolean;
  notifications?: boolean;
  subscribedAfter?: string;
  subscribedBefore?: string;
}

export interface SubscriptionSort {
  field: 'subscribedAt' | 'title' | 'category' | 'updatedAt';
  order: 'asc' | 'desc';
}

class SubscriptionService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  async createSubscription(data: CreateSubscriptionData): Promise<Subscription> {
    const response = await fetch(`${API_BASE}/subscriptions`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to subscribe: ${response.statusText}`);
    }

    const result: ApiResponse<Subscription> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to subscribe');
    }

    return result.data;
  }

  async getSubscriptions(
    page: number = 1,
    limit: number = 20,
    filters?: SubscriptionFilters,
    sort?: SubscriptionSort
  ): Promise<{
    subscriptions: Subscription[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      hasMore: boolean;
    };
  }> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, value.toString());
        }
      });
    }

    if (sort) {
      params.append('sortField', sort.field);
      params.append('sortOrder', sort.order);
    }

    const response = await fetch(`${API_BASE}/subscriptions?${params}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch subscriptions: ${response.statusText}`);
    }

    const result: ApiResponse<{
      subscriptions: Subscription[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        hasMore: boolean;
      };
    }> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch subscriptions');
    }

    return result.data;
  }

  async getSubscriptionStats(): Promise<SubscriptionStats> {
    const response = await fetch(`${API_BASE}/subscriptions/stats`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch subscription stats: ${response.statusText}`);
    }

    const result: ApiResponse<SubscriptionStats> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch subscription stats');
    }

    return result.data;
  }

  async getSubscriptionActivity(
    page: number = 1,
    limit: number = 20
  ): Promise<{
    activities: SubscriptionActivity[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      hasMore: boolean;
    };
  }> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    const response = await fetch(`${API_BASE}/subscriptions/activity?${params}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch subscription activity: ${response.statusText}`);
    }

    const result: ApiResponse<{
      activities: SubscriptionActivity[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        hasMore: boolean;
      };
    }> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch subscription activity');
    }

    return result.data;
  }

  async getRecommendedChannels(limit: number = 10): Promise<any[]> {
    const params = new URLSearchParams({
      limit: limit.toString(),
    });

    const response = await fetch(`${API_BASE}/subscriptions/recommendations?${params}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch recommendations: ${response.statusText}`);
    }

    const result: ApiResponse<any[]> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch recommendations');
    }

    return result.data;
  }

  async updateSubscription(id: string, data: UpdateSubscriptionData): Promise<Subscription> {
    const response = await fetch(`${API_BASE}/subscriptions/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to update subscription: ${response.statusText}`);
    }

    const result: ApiResponse<Subscription> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to update subscription');
    }

    return result.data;
  }

  async deleteSubscription(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/subscriptions/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to unsubscribe: ${response.statusText}`);
    }

    const result: ApiResponse<null> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to unsubscribe');
    }
  }

  async checkSubscriptionStatus(channelId: string): Promise<boolean> {
    const response = await fetch(`${API_BASE}/subscriptions/check/${channelId}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to check subscription status: ${response.statusText}`);
    }

    const result: ApiResponse<{ isSubscribed: boolean }> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to check subscription status');
    }

    return result.data.isSubscribed;
  }

  async bulkSubscribe(channelIds: string[], notifications: boolean = true): Promise<{
    successful: string[];
    failed: Array<{ channelId: string; error: string }>;
  }> {
    const response = await fetch(`${API_BASE}/subscriptions/bulk`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ channelIds, notifications }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to bulk subscribe: ${response.statusText}`);
    }

    const result: ApiResponse<{
      successful: string[];
      failed: Array<{ channelId: string; error: string }>;
    }> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to bulk subscribe');
    }

    return result.data;
  }

  async bulkUnsubscribe(channelIds: string[]): Promise<{
    successful: string[];
    failed: Array<{ channelId: string; error: string }>;
  }> {
    const response = await fetch(`${API_BASE}/subscriptions/bulk`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ channelIds }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to bulk unsubscribe: ${response.statusText}`);
    }

    const result: ApiResponse<{
      successful: string[];
      failed: Array<{ channelId: string; error: string }>;
    }> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to bulk unsubscribe');
    }

    return result.data;
  }

  async exportSubscriptions(): Promise<Blob> {
    const response = await fetch(`${API_BASE}/subscriptions/export`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to export subscriptions: ${response.statusText}`);
    }

    return response.blob();
  }

  async getSubscriptionByChannelId(channelId: string): Promise<Subscription | null> {
    try {
      const { subscriptions } = await this.getSubscriptions(1, 1000);
      return subscriptions.find(sub => sub.channelId === channelId) || null;
    } catch (error) {
      console.error('Failed to get subscription by channel ID:', error);
      return null;
    }
  }
}

export const subscriptionService = new SubscriptionService();
export default subscriptionService;