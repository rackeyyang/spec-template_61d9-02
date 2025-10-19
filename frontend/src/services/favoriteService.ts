import { ApiResponse } from '../types/api';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export interface Favorite {
  id: string;
  userId: string;
  episodeId: string;
  favoritedAt: string;
  episode: {
    id: string;
    title: string;
    description: string;
    audioUrl: string;
    duration: number;
    publishedAt: string;
    channelId: string;
    channel: {
      id: string;
      title: string;
      imageUrl: string;
      category: string;
    };
  };
}

export interface FavoriteStats {
  totalFavorites: number;
  favoritesThisMonth: number;
  averageDuration: number;
  topCategories: Array<{
    category: string;
    count: number;
  }>;
  topChannels: Array<{
    channelId: string;
    channelTitle: string;
    count: number;
  }>;
}

export interface FavoriteRecommendation {
  episodeId: string;
  title: string;
  channelTitle: string;
  category: string;
  score: number;
  reason: string;
}

export interface CreateFavoriteData {
  episodeId: string;
}

export interface FavoriteFilters {
  category?: string;
  channelId?: string;
  minDuration?: number;
  maxDuration?: number;
  favoritedAfter?: string;
  favoritedBefore?: string;
  search?: string;
}

export interface FavoriteSort {
  field: 'favoritedAt' | 'title' | 'duration' | 'publishedAt';
  order: 'asc' | 'desc';
}

export interface FavoriteSummary {
  totalFavorites: number;
  recentFavorites: Favorite[];
  topCategories: Array<{ category: string; count: number }>;
  recommendations: FavoriteRecommendation[];
}

class FavoriteService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  async addToFavorites(data: CreateFavoriteData): Promise<Favorite> {
    const response = await fetch(`${API_BASE}/favorites`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to add to favorites: ${response.statusText}`);
    }

    const result: ApiResponse<Favorite> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to add to favorites');
    }

    return result.data;
  }

  async getFavorites(
    page: number = 1,
    limit: number = 20,
    filters?: FavoriteFilters,
    sort?: FavoriteSort
  ): Promise<{
    favorites: Favorite[];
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

    const response = await fetch(`${API_BASE}/favorites?${params}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch favorites: ${response.statusText}`);
    }

    const result: ApiResponse<{
      favorites: Favorite[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        hasMore: boolean;
      };
    }> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch favorites');
    }

    return result.data;
  }

  async getFavoriteStats(): Promise<FavoriteStats> {
    const response = await fetch(`${API_BASE}/favorites/stats`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch favorite stats: ${response.statusText}`);
    }

    const result: ApiResponse<FavoriteStats> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch favorite stats');
    }

    return result.data;
  }

  async getRecentFavorites(limit: number = 10): Promise<Favorite[]> {
    const params = new URLSearchParams({
      limit: limit.toString(),
    });

    const response = await fetch(`${API_BASE}/favorites/recent?${params}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch recent favorites: ${response.statusText}`);
    }

    const result: ApiResponse<Favorite[]> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch recent favorites');
    }

    return result.data;
  }

  async getRecommendedEpisodes(limit: number = 10): Promise<FavoriteRecommendation[]> {
    const params = new URLSearchParams({
      limit: limit.toString(),
    });

    const response = await fetch(`${API_BASE}/favorites/recommendations?${params}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch recommendations: ${response.statusText}`);
    }

    const result: ApiResponse<FavoriteRecommendation[]> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch recommendations');
    }

    return result.data;
  }

  async getFavoritesSummary(): Promise<FavoriteSummary> {
    const response = await fetch(`${API_BASE}/favorites/summary`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch favorites summary: ${response.statusText}`);
    }

    const result: ApiResponse<FavoriteSummary> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch favorites summary');
    }

    return result.data;
  }

  async getFavoritesByCategory(category: string, limit: number = 20): Promise<Favorite[]> {
    const params = new URLSearchParams({
      limit: limit.toString(),
    });

    const response = await fetch(`${API_BASE}/favorites/category/${encodeURIComponent(category)}?${params}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch favorites by category: ${response.statusText}`);
    }

    const result: ApiResponse<Favorite[]> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch favorites by category');
    }

    return result.data;
  }

  async getFavoritesByChannel(channelId: string, limit: number = 20): Promise<Favorite[]> {
    const params = new URLSearchParams({
      limit: limit.toString(),
    });

    const response = await fetch(`${API_BASE}/favorites/channel/${channelId}?${params}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch favorites by channel: ${response.statusText}`);
    }

    const result: ApiResponse<Favorite[]> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch favorites by channel');
    }

    return result.data;
  }

  async searchFavorites(
    query: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{
    favorites: Favorite[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      hasMore: boolean;
    };
  }> {
    const params = new URLSearchParams({
      q: query,
      page: page.toString(),
      limit: limit.toString(),
    });

    const response = await fetch(`${API_BASE}/favorites/search?${params}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to search favorites: ${response.statusText}`);
    }

    const result: ApiResponse<{
      favorites: Favorite[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        hasMore: boolean;
      };
    }> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to search favorites');
    }

    return result.data;
  }

  async removeFromFavorites(favoriteId: string): Promise<void> {
    const response = await fetch(`${API_BASE}/favorites/${favoriteId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to remove from favorites: ${response.statusText}`);
    }

    const result: ApiResponse<null> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to remove from favorites');
    }
  }

  async removeFromFavoritesByEpisode(episodeId: string): Promise<void> {
    const response = await fetch(`${API_BASE}/favorites/episode/${episodeId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to remove from favorites: ${response.statusText}`);
    }

    const result: ApiResponse<null> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to remove from favorites');
    }
  }

  async checkFavoriteStatus(episodeId: string): Promise<boolean> {
    const response = await fetch(`${API_BASE}/favorites/check/${episodeId}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to check favorite status: ${response.statusText}`);
    }

    const result: ApiResponse<{ isFavorited: boolean }> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to check favorite status');
    }

    return result.data.isFavorited;
  }

  async bulkAddToFavorites(episodeIds: string[]): Promise<{
    successful: string[];
    failed: Array<{ episodeId: string; error: string }>;
  }> {
    const response = await fetch(`${API_BASE}/favorites/bulk`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ episodeIds }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to bulk add to favorites: ${response.statusText}`);
    }

    const result: ApiResponse<{
      successful: string[];
      failed: Array<{ episodeId: string; error: string }>;
    }> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to bulk add to favorites');
    }

    return result.data;
  }

  async bulkRemoveFromFavorites(episodeIds: string[]): Promise<{
    successful: string[];
    failed: Array<{ episodeId: string; error: string }>;
  }> {
    const response = await fetch(`${API_BASE}/favorites/bulk`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ episodeIds }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to bulk remove from favorites: ${response.statusText}`);
    }

    const result: ApiResponse<{
      successful: string[];
      failed: Array<{ episodeId: string; error: string }>;
    }> = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to bulk remove from favorites');
    }

    return result.data;
  }

  async exportFavorites(): Promise<Blob> {
    const response = await fetch(`${API_BASE}/favorites/export`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to export favorites: ${response.statusText}`);
    }

    return response.blob();
  }

  async getFavoriteByEpisodeId(episodeId: string): Promise<Favorite | null> {
    try {
      const { favorites } = await this.getFavorites(1, 1000);
      return favorites.find(fav => fav.episodeId === episodeId) || null;
    } catch (error) {
      console.error('Failed to get favorite by episode ID:', error);
      return null;
    }
  }
}

export const favoriteService = new FavoriteService();
export default favoriteService;