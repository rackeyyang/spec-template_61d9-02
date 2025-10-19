import { ApiResponse } from '../types/api';
import { UserProfile, UserPreferences, ListenHistory } from '../types/user';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export interface ProfileStats {
  totalListenTime: number;
  episodesCompleted: number;
  favoriteEpisodes: number;
  subscriptions: number;
}

export interface ActivityItem {
  id: string;
  type: 'listen' | 'subscribe' | 'favorite' | 'complete';
  episodeId?: string;
  channelId?: string;
  episodeTitle?: string;
  channelName?: string;
  timestamp: string;
  progress?: number;
}

export interface UpdateProfileData {
  username?: string;
  email?: string;
  bio?: string;
  avatar?: string;
  preferences?: UserPreferences;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

class ProfileService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  async getUserProfile(): Promise<UserProfile> {
    const response = await fetch(`${API_BASE}/profile`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch profile: ${response.statusText}`);
    }

    const data: ApiResponse<UserProfile> = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to fetch profile');
    }

    return data.data;
  }

  async updateProfile(profileData: UpdateProfileData): Promise<UserProfile> {
    const response = await fetch(`${API_BASE}/profile`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(profileData),
    });

    if (!response.ok) {
      throw new Error(`Failed to update profile: ${response.statusText}`);
    }

    const data: ApiResponse<UserProfile> = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to update profile');
    }

    return data.data;
  }

  async changePassword(passwordData: ChangePasswordData): Promise<void> {
    const response = await fetch(`${API_BASE}/profile/password`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(passwordData),
    });

    if (!response.ok) {
      throw new Error(`Failed to change password: ${response.statusText}`);
    }

    const data: ApiResponse<null> = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to change password');
    }
  }

  async deleteAccount(): Promise<void> {
    const response = await fetch(`${API_BASE}/profile`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to delete account: ${response.statusText}`);
    }

    const data: ApiResponse<null> = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to delete account');
    }

    // Clear local storage after successful deletion
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  async getSubscriptions(): Promise<any[]> {
    const response = await fetch(`${API_BASE}/profile/subscriptions`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch subscriptions: ${response.statusText}`);
    }

    const data: ApiResponse<any[]> = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to fetch subscriptions');
    }

    return data.data;
  }

  async getFavorites(): Promise<any[]> {
    const response = await fetch(`${API_BASE}/profile/favorites`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch favorites: ${response.statusText}`);
    }

    const data: ApiResponse<any[]> = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to fetch favorites');
    }

    return data.data;
  }

  async getStats(): Promise<ProfileStats> {
    const response = await fetch(`${API_BASE}/profile/stats`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch stats: ${response.statusText}`);
    }

    const data: ApiResponse<ProfileStats> = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to fetch stats');
    }

    return data.data;
  }

  async getActivity(page: number = 1, limit: number = 20): Promise<{
    activities: ActivityItem[];
    total: number;
    hasMore: boolean;
  }> {
    const response = await fetch(`${API_BASE}/profile/activity?page=${page}&limit=${limit}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch activity: ${response.statusText}`);
    }

    const data: ApiResponse<{
      activities: ActivityItem[];
      total: number;
      hasMore: boolean;
    }> = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to fetch activity');
    }

    return data.data;
  }

  async exportData(): Promise<Blob> {
    const response = await fetch(`${API_BASE}/profile/export`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to export data: ${response.statusText}`);
    }

    return response.blob();
  }
}

export const profileService = new ProfileService();
export default profileService;