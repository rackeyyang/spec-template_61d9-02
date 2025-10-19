import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  subscriptionService,
  Subscription,
  SubscriptionStats,
  SubscriptionActivity,
  CreateSubscriptionData,
  UpdateSubscriptionData,
  SubscriptionFilters,
  SubscriptionSort,
} from '../services/subscriptionService';

export interface UseSubscriptionReturn {
  subscriptions: Subscription[];
  stats: SubscriptionStats | null;
  activities: SubscriptionActivity[];
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
  subscribe: (data: CreateSubscriptionData) => Promise<Subscription>;
  unsubscribe: (subscriptionId: string) => Promise<void>;
  unsubscribeByChannel: (channelId: string) => Promise<void>;
  updateSubscription: (id: string, data: UpdateSubscriptionData) => Promise<Subscription>;
  checkSubscriptionStatus: (channelId: string) => Promise<boolean>;
  bulkSubscribe: (channelIds: string[], notifications?: boolean) => Promise<{
    successful: string[];
    failed: Array<{ channelId: string; error: string }>;
  }>;
  bulkUnsubscribe: (channelIds: string[]) => Promise<{
    successful: string[];
    failed: Array<{ channelId: string; error: string }>;
  }>;
  refreshSubscriptions: () => Promise<void>;
  refreshStats: () => Promise<void>;
  refreshActivities: () => Promise<void>;
  loadMore: () => Promise<void>;
  setFilters: (filters: SubscriptionFilters) => void;
  setSort: (sort: SubscriptionSort) => void;
}

export const useSubscription = (): UseSubscriptionReturn => {
  const { user, isAuthenticated } = useAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [stats, setStats] = useState<SubscriptionStats | null>(null);
  const [activities, setActivities] = useState<SubscriptionActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    hasMore: false,
  });
  const [filters, setFilters] = useState<SubscriptionFilters>({});
  const [sort, setSort] = useState<SubscriptionSort>({
    field: 'subscribedAt',
    order: 'desc',
  });

  const handleError = useCallback((error: any, defaultMessage: string) => {
    const message = error?.message || defaultMessage;
    setError(message);
    console.error(defaultMessage, error);
  }, []);

  const fetchSubscriptions = useCallback(async (
    page: number = 1,
    append: boolean = false
  ) => {
    if (!isAuthenticated) return;

    try {
      setLoading(true);
      setError(null);

      const result = await subscriptionService.getSubscriptions(
        page,
        pagination.limit,
        filters,
        sort
      );

      if (append) {
        setSubscriptions(prev => [...prev, ...result.subscriptions]);
      } else {
        setSubscriptions(result.subscriptions);
      }

      setPagination(result.pagination);
    } catch (error: any) {
      handleError(error, 'Failed to fetch subscriptions');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, pagination.limit, filters, sort, handleError]);

  const fetchStats = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const statsData = await subscriptionService.getSubscriptionStats();
      setStats(statsData);
    } catch (error: any) {
      console.error('Failed to fetch subscription stats:', error);
      // Don't set error state for stats as it's not critical
    }
  }, [isAuthenticated]);

  const fetchActivities = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const result = await subscriptionService.getSubscriptionActivity(1, 20);
      setActivities(result.activities);
    } catch (error: any) {
      console.error('Failed to fetch subscription activities:', error);
      // Don't set error state for activities as it's not critical
    }
  }, [isAuthenticated]);

  const subscribe = useCallback(async (data: CreateSubscriptionData): Promise<Subscription> => {
    try {
      setError(null);
      const subscription = await subscriptionService.createSubscription(data);
      
      // Add to local state
      setSubscriptions(prev => [subscription, ...prev]);
      
      // Refresh stats
      fetchStats();
      
      return subscription;
    } catch (error: any) {
      handleError(error, 'Failed to subscribe');
      throw error;
    }
  }, [handleError, fetchStats]);

  const unsubscribe = useCallback(async (subscriptionId: string): Promise<void> => {
    try {
      setError(null);
      await subscriptionService.deleteSubscription(subscriptionId);
      
      // Remove from local state
      setSubscriptions(prev => prev.filter(sub => sub.id !== subscriptionId));
      
      // Refresh stats
      fetchStats();
    } catch (error: any) {
      handleError(error, 'Failed to unsubscribe');
      throw error;
    }
  }, [handleError, fetchStats]);

  const unsubscribeByChannel = useCallback(async (channelId: string): Promise<void> => {
    try {
      setError(null);
      
      // Find subscription by channel ID
      const subscription = subscriptions.find(sub => sub.channelId === channelId);
      if (subscription) {
        await unsubscribe(subscription.id);
      } else {
        throw new Error('Subscription not found');
      }
    } catch (error: any) {
      handleError(error, 'Failed to unsubscribe');
      throw error;
    }
  }, [subscriptions, unsubscribe, handleError]);

  const updateSubscription = useCallback(async (
    id: string,
    data: UpdateSubscriptionData
  ): Promise<Subscription> => {
    try {
      setError(null);
      const updatedSubscription = await subscriptionService.updateSubscription(id, data);
      
      // Update local state
      setSubscriptions(prev =>
        prev.map(sub => sub.id === id ? updatedSubscription : sub)
      );
      
      return updatedSubscription;
    } catch (error: any) {
      handleError(error, 'Failed to update subscription');
      throw error;
    }
  }, [handleError]);

  const checkSubscriptionStatus = useCallback(async (channelId: string): Promise<boolean> => {
    try {
      return await subscriptionService.checkSubscriptionStatus(channelId);
    } catch (error: any) {
      console.error('Failed to check subscription status:', error);
      return false;
    }
  }, []);

  const bulkSubscribe = useCallback(async (
    channelIds: string[],
    notifications: boolean = true
  ): Promise<{
    successful: string[];
    failed: Array<{ channelId: string; error: string }>;
  }> => {
    try {
      setError(null);
      const result = await subscriptionService.bulkSubscribe(channelIds, notifications);
      
      // Refresh subscriptions and stats
      fetchSubscriptions();
      fetchStats();
      
      return result;
    } catch (error: any) {
      handleError(error, 'Failed to bulk subscribe');
      throw error;
    }
  }, [handleError, fetchSubscriptions, fetchStats]);

  const bulkUnsubscribe = useCallback(async (
    channelIds: string[]
  ): Promise<{
    successful: string[];
    failed: Array<{ channelId: string; error: string }>;
  }> => {
    try {
      setError(null);
      const result = await subscriptionService.bulkUnsubscribe(channelIds);
      
      // Refresh subscriptions and stats
      fetchSubscriptions();
      fetchStats();
      
      return result;
    } catch (error: any) {
      handleError(error, 'Failed to bulk unsubscribe');
      throw error;
    }
  }, [handleError, fetchSubscriptions, fetchStats]);

  const refreshSubscriptions = useCallback(async () => {
    await fetchSubscriptions(1, false);
  }, [fetchSubscriptions]);

  const refreshStats = useCallback(async () => {
    await fetchStats();
  }, [fetchStats]);

  const refreshActivities = useCallback(async () => {
    await fetchActivities();
  }, [fetchActivities]);

  const loadMore = useCallback(async () => {
    if (pagination.hasMore && !loading) {
      await fetchSubscriptions(pagination.page + 1, true);
    }
  }, [pagination.hasMore, pagination.page, loading, fetchSubscriptions]);

  // Initial load
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchSubscriptions();
      fetchStats();
      fetchActivities();
    }
  }, [isAuthenticated, user, fetchSubscriptions, fetchStats, fetchActivities]);

  // Refetch when filters or sort change
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchSubscriptions(1, false);
    }
  }, [filters, sort, isAuthenticated, user, fetchSubscriptions]);

  return {
    subscriptions,
    stats,
    activities,
    loading,
    error,
    pagination,
    subscribe,
    unsubscribe,
    unsubscribeByChannel,
    updateSubscription,
    checkSubscriptionStatus,
    bulkSubscribe,
    bulkUnsubscribe,
    refreshSubscriptions,
    refreshStats,
    refreshActivities,
    loadMore,
    setFilters,
    setSort,
  };
};