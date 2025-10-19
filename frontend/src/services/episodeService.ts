import axios from 'axios';
import { Episode } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface EpisodeSearchParams {
  search?: string;
  channelId?: string;
  minDuration?: number;
  maxDuration?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface EpisodeListResponse {
  episodes: Episode[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface EpisodeDetailResponse {
  episode: Episode & {
    channel: {
      id: string;
      title: string;
      authorName: string;
      coverImageUrl?: string;
    };
    listenProgress?: number;
    relatedEpisodes: Episode[];
  };
}

export interface UpdateProgressData {
  progress: number;
  completed: boolean;
}

export interface EpisodeStats {
  totalListened: number;
  totalCompleted: number;
  totalListenTime: number;
  averageProgress: number;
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
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const episodeService = {
  /**
   * 搜索节目
   */
  async searchEpisodes(params: EpisodeSearchParams = {}): Promise<EpisodeListResponse> {
    try {
      const response = await apiClient.get<ApiResponse<Episode[]>>('/episodes', {
        params,
      });
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '搜索节目失败');
      }

      return {
        episodes: response.data.data,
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
      throw new Error('搜索节目失败，请重试');
    }
  },

  /**
   * 获取节目详情
   */
  async getEpisodeById(episodeId: string): Promise<EpisodeDetailResponse> {
    try {
      const response = await apiClient.get<ApiResponse<EpisodeDetailResponse>>(
        `/episodes/${episodeId}`
      );
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取节目详情失败');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('获取节目详情失败，请重试');
    }
  },

  /**
   * 获取最新节目
   */
  async getRecentEpisodes(limit = 20): Promise<Episode[]> {
    try {
      const response = await apiClient.get<ApiResponse<Episode[]>>('/episodes/recent', {
        params: { limit },
      });
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取最新节目失败');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('获取最新节目失败，请重试');
    }
  },

  /**
   * 获取热门节目
   */
  async getTrendingEpisodes(limit = 20): Promise<Episode[]> {
    try {
      const response = await apiClient.get<ApiResponse<Episode[]>>('/episodes/trending', {
        params: { limit },
      });
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取热门节目失败');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('获取热门节目失败，请重试');
    }
  },

  /**
   * 更新收听进度
   */
  async updateProgress(episodeId: string, progressData: UpdateProgressData): Promise<{
    progress: number;
    completed: boolean;
    updatedAt: string;
  }> {
    try {
      const response = await apiClient.post<ApiResponse<{
        progress: number;
        completed: boolean;
        updatedAt: string;
      }>>(`/episodes/${episodeId}/progress`, progressData);
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '更新进度失败');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('更新进度失败，请重试');
    }
  },

  /**
   * 获取用户收听历史
   */
  async getUserListenHistory(params: { page?: number; limit?: number } = {}): Promise<EpisodeListResponse> {
    try {
      const response = await apiClient.get<ApiResponse<Episode[]>>('/episodes/user/history', {
        params,
      });
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取收听历史失败');
      }

      return {
        episodes: response.data.data,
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
      throw new Error('获取收听历史失败，请重试');
    }
  },

  /**
   * 获取用户已完成的节目
   */
  async getUserCompletedEpisodes(params: { page?: number; limit?: number } = {}): Promise<EpisodeListResponse> {
    try {
      const response = await apiClient.get<ApiResponse<Episode[]>>('/episodes/user/completed', {
        params,
      });
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取已完成节目失败');
      }

      return {
        episodes: response.data.data,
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
      throw new Error('获取已完成节目失败，请重试');
    }
  },

  /**
   * 获取用户节目统计
   */
  async getUserEpisodeStats(): Promise<EpisodeStats> {
    try {
      const response = await apiClient.get<ApiResponse<EpisodeStats>>('/episodes/user/stats');
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || '获取用户统计失败');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('获取用户统计失败，请重试');
    }
  },

  /**
   * 格式化时长
   */
  formatDuration(seconds: number): string {
    if (seconds < 0) return '0:00';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
  },

  /**
   * 格式化文件大小
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  },

  /**
   * 计算进度百分比
   */
  calculateProgress(currentTime: number, totalDuration: number): number {
    if (totalDuration <= 0) return 0;
    const percentage = (currentTime / totalDuration) * 100;
    return Math.min(100, Math.round(percentage));
  },
};