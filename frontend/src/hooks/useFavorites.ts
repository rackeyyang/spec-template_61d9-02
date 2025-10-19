import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  favoriteService,
  Favorite,
  FavoriteStats,
  FavoriteRecommendation,
  FavoriteSummary,
  CreateFavoriteData,
  FavoriteFilters,
  FavoriteSort,
} from '../services/favoriteService';

export interface UseFavoritesReturn {
  favorites: Favorite[];
  stats: FavoriteStats | null;
  recommendations: FavoriteRecommendation[];
  summary: FavoriteSummary | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
  addToFavorites: (data: CreateFavoriteData) => Promise<Favorite>;
  removeFromFavorites: (favoriteId: string) => Promise<void>;
  removeFromFavoritesByEpisode: (episodeId: string) => Promise<void>;
  checkFavoriteStatus: (episodeId: string) => Promise<boolean>;
  searchFavorites: (query: string) => Promise<void>;
  getFavoritesByCategory: (category: string) => Promise<Favorite[]>;
  getFavoritesByChannel: (channelId: string) => Promise<Favorite[]>;
  bulkAddToFavorites: (episodeIds: string[]) => Promise<{
    successful: string[];
    failed: Array<{ episodeId: string; error: string }>;
  }>;
  bulkRemoveFromFavorites: (episodeIds: string[]) => Promise<{
    successful: string[];
    failed: Array<{ episodeId: string; error: string }>;
  }>;
  refreshFavorites: () => Promise<void>;
  refreshStats: () => Promise<void>;
  refreshRecommendations: () => Promise<void>;
  refreshSummary: () => Promise<void>;
  loadMore: () => Promise<void>;
  setFilters: (filters: FavoriteFilters) => void;
  setSort: (sort: FavoriteSort) => void;
}

export const useFavorites = (): UseFavoritesReturn => {
  const { user, isAuthenticated } = useAuth();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [stats, setStats] = useState<FavoriteStats | null>(null);
  const [recommendations, setRecommendations] = useState<FavoriteRecommendation[]>([]);
  const [summary, setSummary] = useState<FavoriteSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    hasMore: false,
  });
  const [filters, setFilters] = useState<FavoriteFilters>({});
  const [sort, setSort] = useState<FavoriteSort>({
    field: 'favoritedAt',
    order: 'desc',
  });

  const handleError = useCallback((error: any, defaultMessage: string) => {
    const message = error?.message || defaultMessage;
    setError(message);
    console.error(defaultMessage, error);
  }, []);

  const fetchFavorites = useCallback(async (
    page: number = 1,
    append: boolean = false
  ) => {
    if (!isAuthenticated) return;

    try {
      setLoading(true);
      setError(null);

      const result = await favoriteService.getFavorites(
        page,
        pagination.limit,
        filters,
        sort
      );

      if (append) {
        setFavorites(prev => [...prev, ...result.favorites]);
      } else {
        setFavorites(result.favorites);
      }

      setPagination(result.pagination);
    } catch (error: any) {
      handleError(error, 'Failed to fetch favorites');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, pagination.limit, filters, sort, handleError]);

  const fetchStats = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const statsData = await favoriteService.getFavoriteStats();
      setStats(statsData);
    } catch (error: any) {
      console.error('Failed to fetch favorite stats:', error);
      // Don't set error state for stats as it's not critical
    }
  }, [isAuthenticated]);

  const fetchRecommendations = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const recommendationsData = await favoriteService.getRecommendedEpisodes(10);
      setRecommendations(recommendationsData);
    } catch (error: any) {
      console.error('Failed to fetch recommendations:', error);
      // Don't set error state for recommendations as it's not critical
    }
  }, [isAuthenticated]);

  const fetchSummary = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const summaryData = await favoriteService.getFavoritesSummary();
      setSummary(summaryData);
    } catch (error: any) {
      console.error('Failed to fetch favorites summary:', error);
      // Don't set error state for summary as it's not critical
    }
  }, [isAuthenticated]);

  const addToFavorites = useCallback(async (data: CreateFavoriteData): Promise<Favorite> => {
    try {
      setError(null);
      const favorite = await favoriteService.addToFavorites(data);
      
      // Add to local state
      setFavorites(prev => [favorite, ...prev]);
      
      // Refresh stats and summary
      fetchStats();
      fetchSummary();
      
      return favorite;
    } catch (error: any) {
      handleError(error, 'Failed to add to favorites');
      throw error;
    }
  }, [handleError, fetchStats, fetchSummary]);

  const removeFromFavorites = useCallback(async (favoriteId: string): Promise<void> => {
    try {
      setError(null);
      await favoriteService.removeFromFavorites(favoriteId);
      
      // Remove from local state
      setFavorites(prev => prev.filter(fav => fav.id !== favoriteId));
      
      // Refresh stats and summary
      fetchStats();
      fetchSummary();
    } catch (error: any) {
      handleError(error, 'Failed to remove from favorites');
      throw error;
    }
  }, [handleError, fetchStats, fetchSummary]);

  const removeFromFavoritesByEpisode = useCallback(async (episodeId: string): Promise<void> => {
    try {
      setError(null);
      await favoriteService.removeFromFavoritesByEpisode(episodeId);
      
      // Remove from local state
      setFavorites(prev => prev.filter(fav => fav.episodeId !== episodeId));
      
      // Refresh stats and summary
      fetchStats();
      fetchSummary();
    } catch (error: any) {
      handleError(error, 'Failed to remove from favorites');
      throw error;
    }
  }, [handleError, fetchStats, fetchSummary]);

  const checkFavoriteStatus = useCallback(async (episodeId: string): Promise<boolean> => {
    try {
      return await favoriteService.checkFavoriteStatus(episodeId);
    } catch (error: any) {
      console.error('Failed to check favorite status:', error);
      return false;
    }
  }, []);

  const searchFavorites = useCallback(async (query: string): Promise<void> => {
    if (!isAuthenticated) return;

    try {
      setLoading(true);
      setError(null);

      const result = await favoriteService.searchFavorites(query, 1, pagination.limit);
      setFavorites(result.favorites);
      setPagination(result.pagination);
    } catch (error: any) {
      handleError(error, 'Failed to search favorites');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, pagination.limit, handleError]);

  const getFavoritesByCategory = useCallback(async (category: string): Promise<Favorite[]> => {
    try {
      return await favoriteService.getFavoritesByCategory(category);
    } catch (error: any) {
      console.error('Failed to get favorites by category:', error);
      return [];
    }
  }, []);

  const getFavoritesByChannel = useCallback(async (channelId: string): Promise<Favorite[]> => {
    try {
      return await favoriteService.getFavoritesByChannel(channelId);
    } catch (error: any) {
      console.error('Failed to get favorites by channel:', error);
      return [];
    }
  }, []);

  const bulkAddToFavorites = useCallback(async (
    episodeIds: string[]
  ): Promise<{
    successful: string[];
    failed: Array<{ episodeId: string; error: string }>;
  }> => {
    try {
      setError(null);
      const result = await favoriteService.bulkAddToFavorites(episodeIds);
      
      // Refresh favorites, stats, and summary
      fetchFavorites();
      fetchStats();
      fetchSummary();
      
      return result;
    } catch (error: any) {
      handleError(error, 'Failed to bulk add to favorites');
      throw error;
    }
  }, [handleError, fetchFavorites, fetchStats, fetchSummary]);

  const bulkRemoveFromFavorites = useCallback(async (
    episodeIds: string[]
  ): Promise<{
    successful: string[];
    failed: Array<{ episodeId: string; error: string }>;
  }> => {
    try {
      setError(null);
      const result = await favoriteService.bulkRemoveFromFavorites(episodeIds);
      
      // Refresh favorites, stats, and summary
      fetchFavorites();
      fetchStats();
      fetchSummary();
      
      return result;
    } catch (error: any) {
      handleError(error, 'Failed to bulk remove from favorites');
      throw error;
    }
  }, [handleError, fetchFavorites, fetchStats, fetchSummary]);

  const refreshFavorites = useCallback(async () => {
    await fetchFavorites(1, false);
  }, [fetchFavorites]);

  const refreshStats = useCallback(async () => {
    await fetchStats();
  }, [fetchStats]);

  const refreshRecommendations = useCallback(async () => {
    await fetchRecommendations();
  }, [fetchRecommendations]);

  const refreshSummary = useCallback(async () => {
    await fetchSummary();
  }, [fetchSummary]);

  const loadMore = useCallback(async () => {
    if (pagination.hasMore && !loading) {
      await fetchFavorites(pagination.page + 1, true);
    }
  }, [pagination.hasMore, pagination.page, loading, fetchFavorites]);

  // Initial load
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchFavorites();
      fetchStats();
      fetchRecommendations();
      fetchSummary();
    }
  }, [isAuthenticated, user, fetchFavorites, fetchStats, fetchRecommendations, fetchSummary]);

  // Refetch when filters or sort change
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchFavorites(1, false);
    }
  }, [filters, sort, isAuthenticated, user, fetchFavorites]);

  return {
    favorites,
    stats,
    recommendations,
    summary,
    loading,
    error,
    pagination,
    addToFavorites,
    removeFromFavorites,
    removeFromFavoritesByEpisode,
    checkFavoriteStatus,
    searchFavorites,
    getFavoritesByCategory,
    getFavoritesByChannel,
    bulkAddToFavorites,
    bulkRemoveFromFavorites,
    refreshFavorites,
    refreshStats,
    refreshRecommendations,
    refreshSummary,
    loadMore,
    setFilters,
    setSort,
  };
};