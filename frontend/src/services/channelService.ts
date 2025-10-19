import axios from 'axios';
import { Channel } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface ChannelSearchParams {
  search?: string;
  category?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface ChannelListResponse {
  channels: Channel[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ChannelDetailResponse {
  channel: Channel & {
    isSubscribed?: boolean;
  };
  episodes: any[];
  episodePagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  message?: string;
  pagination?: any;
}

// 创建axios实例
const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 添加请求拦截器以包含认证token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 添加响应拦截器处理错误
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token过期或无效
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const channelService = {
  /**
   * 获取频道列表
   */
  async getChannels(params: ChannelSearchParams = {}): Promise<ChannelListResponse> {
    try {
      const response = await apiClient.get<ApiResponse<Channel[]>>('/channels', {
        params,
      });
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取频道列表失败');
      }

      return {
        channels: response.data.data,
        pagination: response.data.pagination || {
          page: 1,
          limit: 20,
          total: response.data.data.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('获取频道列表失败，请重试');
    }
  },

  /**
   * 获取频道详情
   */
  async getChannelById(
    channelId: string,
    episodeParams: { page?: number; limit?: number } = {}
  ): Promise<ChannelDetailResponse> {
    try {
      const response = await apiClient.get<ApiResponse<ChannelDetailResponse>>(
        `/channels/${channelId}`,
        {
          params: {
            episodePage: episodeParams.page,
            episodeLimit: episodeParams.limit,
          },
        }
      );
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取频道详情失败');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('获取频道详情失败，请重试');
    }
  },

  /**
   * 获取热门频道
   */
  async getPopularChannels(limit = 10): Promise<Channel[]> {
    try {
      const response = await apiClient.get<ApiResponse<Channel[]>>('/channels/popular', {
        params: { limit },
      });
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取热门频道失败');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('获取热门频道失败，请重试');
    }
  },

  /**
   * 获取最近更新的频道
   */
  async getRecentChannels(limit = 10): Promise<Channel[]> {
    try {
      const response = await apiClient.get<ApiResponse<Channel[]>>('/channels/recent', {
        params: { limit },
      });
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取最新频道失败');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('获取最新频道失败，请重试');
    }
  },

  /**
   * 根据分类获取频道
   */
  async getChannelsByCategory(category: string, limit = 20): Promise<Channel[]> {
    try {
      const response = await apiClient.get<ApiResponse<Channel[]>>(
        `/channels/categories/${category}`,
        {
          params: { limit },
        }
      );
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取分类频道失败');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('获取分类频道失败，请重试');
    }
  },

  /**
   * 订阅频道
   */
  async subscribeToChannel(channelId: string): Promise<{ subscription: any }> {
    try {
      const response = await apiClient.post<ApiResponse<{ subscription: any }>>(
        `/channels/${channelId}/subscribe`
      );
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '订阅失败');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('订阅失败，请重试');
    }
  },

  /**
   * 取消订阅频道
   */
  async unsubscribeFromChannel(channelId: string): Promise<void> {
    try {
      const response = await apiClient.delete<ApiResponse<null>>(
        `/channels/${channelId}/subscribe`
      );
      
      if (!response.data.success) {
        throw new Error(response.data.error || '取消订阅失败');
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('取消订阅失败，请重试');
    }
  },

  /**
   * 获取用户订阅的频道
   */
  async getUserSubscriptions(params: { page?: number; limit?: number } = {}): Promise<ChannelListResponse> {
    try {
      const response = await apiClient.get<ApiResponse<Channel[]>>('/channels/user/subscriptions', {
        params,
      });
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取订阅频道失败');
      }

      return {
        channels: response.data.data,
        pagination: response.data.pagination || {
          page: 1,
          limit: 20,
          total: response.data.data.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('获取订阅频道失败，请重试');
    }
  },

  /**
   * 搜索频道
   */
  async searchChannels(
    query: string,
    filters: {
      categories?: string[];
      minSubscribers?: number;
      maxSubscribers?: number;
      hasEpisodes?: boolean;
    } = {}
  ): Promise<Channel[]> {
    try {
      const params: any = { q: query };
      
      if (filters.categories && filters.categories.length > 0) {
        params.categories = filters.categories.join(',');
      }
      
      if (filters.minSubscribers !== undefined) {
        params.minSubscribers = filters.minSubscribers;
      }
      
      if (filters.maxSubscribers !== undefined) {
        params.maxSubscribers = filters.maxSubscribers;
      }
      
      if (filters.hasEpisodes !== undefined) {
        params.hasEpisodes = filters.hasEpisodes;
      }

      const response = await apiClient.get<ApiResponse<Channel[]>>('/channels/search', {
        params,
      });
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '搜索频道失败');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('搜索频道失败，请重试');
    }
  },

  /**
   * 检查用户是否已认证
   */
  isAuthenticated(): boolean {
    const token = localStorage.getItem('auth_token');
    return !!token;
  },

  /**
   * 格式化订阅数
   */
  formatSubscriberCount(count: number): string {
    if (count < 1000) {
      return count.toString();
    } else if (count < 10000) {
      return `${(count / 1000).toFixed(1)}k`;
    } else if (count < 100000) {
      return `${Math.floor(count / 1000)}k`;
    } else if (count < 1000000) {
      return `${(count / 10000).toFixed(1)}万`;
    } else {
      return `${(count / 1000000).toFixed(1)}M`;
    }
  },

  /**
   * 格式化节目数
   */
  formatEpisodeCount(count: number): string {
    if (count === 1) {
      return '1 集';
    } else {
      return `${count} 集`;
    }
  },
};