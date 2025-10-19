import { useState, useEffect, useCallback } from 'react';
import { ListenHistory } from '../types/user';
import { ApiResponse } from '../types/api';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export interface ListenHistoryStats {
  totalListenTime: number;
  averageListenTime: number;
  completedEpisodes: number;
  totalEpisodes: number;
  completionRate: number;
  streakDays: number;
  favoriteGenres: string[];
}

export interface CreateListenHistoryData {
  episodeId: string;
  currentTime: number;
  totalDuration: number;
  completed?: boolean;
}

export interface UpdateListenHistoryData {
  currentTime?: number;
  totalDuration?: number;
  completed?: boolean;
}

export interface UseListenHistoryReturn {
  history: ListenHistory[];
  stats: ListenHistoryStats | null;
  loading: boolean;
  error: string | null;
  createHistory: (data: CreateListenHistoryData) => Promise<ListenHistory>;
  updateHistory: (id: string, data: UpdateListenHistoryData) => Promise<ListenHistory>;
  deleteHistory: (id: string) => Promise<void>;
  getHistoryByEpisode: (episodeId: string) => Promise<ListenHistory | null>;
  refreshHistory: () => Promise<void>;
  refreshStats: () => Promise<void>;
}

export const useListenHistory = (): UseListenHistoryReturn => {
  const [history, setHistory] = useState<ListenHistory[]>([]);
  const [stats, setStats] = useState<ListenHistoryStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getAuthHeaders = useCallback((): HeadersInit => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }, []);

  const handleApiError = useCallback((error: any, defaultMessage: string) => {
    const message = error?.message || defaultMessage;
    setError(message);
    throw new Error(message);
  }, []);

  const fetchHistory = useCallback(async (page: number = 1, limit: number = 50) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `${API_BASE}/listen-history?page=${page}&limit=${limit}`,
        {
          method: 'GET',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch listen history: ${response.statusText}`);
      }

      const data: ApiResponse<{
        history: ListenHistory[];
        total: number;
        hasMore: boolean;
      }> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch listen history');
      }

      setHistory(data.data.history);
    } catch (error: any) {
      handleApiError(error, 'Failed to fetch listen history');
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, handleApiError]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/listen-history/stats`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch listen history stats: ${response.statusText}`);
      }

      const data: ApiResponse<ListenHistoryStats> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch listen history stats');
      }

      setStats(data.data);
    } catch (error: any) {
      console.error('Failed to fetch listen history stats:', error);
      // Don't set error state for stats as it's not critical
    }
  }, [getAuthHeaders]);

  const createHistory = useCallback(async (data: CreateListenHistoryData): Promise<ListenHistory> => {
    try {
      setError(null);

      const response = await fetch(`${API_BASE}/listen-history`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`Failed to create listen history: ${response.statusText}`);
      }

      const result: ApiResponse<ListenHistory> = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to create listen history');
      }

      // Add to local state
      setHistory(prev => [result.data, ...prev]);
      
      // Refresh stats
      fetchStats();

      return result.data;
    } catch (error: any) {
      handleApiError(error, 'Failed to create listen history');
      throw error;
    }
  }, [getAuthHeaders, handleApiError, fetchStats]);

  const updateHistory = useCallback(async (id: string, data: UpdateListenHistoryData): Promise<ListenHistory> => {
    try {
      setError(null);

      const response = await fetch(`${API_BASE}/listen-history/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`Failed to update listen history: ${response.statusText}`);
      }

      const result: ApiResponse<ListenHistory> = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to update listen history');
      }

      // Update local state
      setHistory(prev => 
        prev.map(item => item.id === id ? result.data : item)
      );

      // Refresh stats
      fetchStats();

      return result.data;
    } catch (error: any) {
      handleApiError(error, 'Failed to update listen history');
      throw error;
    }
  }, [getAuthHeaders, handleApiError, fetchStats]);

  const deleteHistory = useCallback(async (id: string): Promise<void> => {
    try {
      setError(null);

      const response = await fetch(`${API_BASE}/listen-history/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to delete listen history: ${response.statusText}`);
      }

      const result: ApiResponse<null> = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to delete listen history');
      }

      // Remove from local state
      setHistory(prev => prev.filter(item => item.id !== id));

      // Refresh stats
      fetchStats();
    } catch (error: any) {
      handleApiError(error, 'Failed to delete listen history');
    }
  }, [getAuthHeaders, handleApiError, fetchStats]);

  const getHistoryByEpisode = useCallback(async (episodeId: string): Promise<ListenHistory | null> => {
    try {
      setError(null);

      const response = await fetch(`${API_BASE}/listen-history/episode/${episodeId}`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`Failed to fetch episode history: ${response.statusText}`);
      }

      const result: ApiResponse<ListenHistory> = await response.json();

      if (!result.success) {
        if (result.error?.includes('not found')) {
          return null;
        }
        throw new Error(result.error || 'Failed to fetch episode history');
      }

      return result.data;
    } catch (error: any) {
      handleApiError(error, 'Failed to fetch episode history');
      return null;
    }
  }, [getAuthHeaders, handleApiError]);

  const refreshHistory = useCallback(async () => {
    await fetchHistory();
  }, [fetchHistory]);

  const refreshStats = useCallback(async () => {
    await fetchStats();
  }, [fetchStats]);

  // Initial load
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchHistory();
      fetchStats();
    }
  }, [fetchHistory, fetchStats]);

  return {
    history,
    stats,
    loading,
    error,
    createHistory,
    updateHistory,
    deleteHistory,
    getHistoryByEpisode,
    refreshHistory,
    refreshStats,
  };
};

export default useListenHistory;