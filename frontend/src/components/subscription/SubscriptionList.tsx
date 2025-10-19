import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSubscription } from '../../hooks/useSubscription';
import { Subscription } from '../../services/subscriptionService';
import SubscribeButton from '../ui/SubscribeButton';

interface SubscriptionListProps {
  subscriptions?: Subscription[];
  loading?: boolean;
  error?: string | null;
  showManageButton?: boolean;
  compact?: boolean;
  limit?: number;
  className?: string;
}

const SubscriptionList: React.FC<SubscriptionListProps> = ({
  subscriptions: externalSubscriptions,
  loading: externalLoading,
  error: externalError,
  showManageButton = true,
  compact = false,
  limit,
  className = '',
}) => {
  const {
    subscriptions: hookSubscriptions,
    loading: hookLoading,
    error: hookError,
    refreshSubscriptions,
  } = useSubscription();

  const [imageErrors, setImageErrors] = useState<Set<string>>(new Set());

  // Use external data if provided, otherwise use hook data
  const subscriptions = externalSubscriptions || hookSubscriptions;
  const loading = externalLoading !== undefined ? externalLoading : hookLoading;
  const error = externalError !== undefined ? externalError : hookError;

  const displaySubscriptions = limit ? subscriptions.slice(0, limit) : subscriptions;

  const handleImageError = (channelId: string) => {
    setImageErrors(prev => new Set(prev).add(channelId));
  };

  const handleSubscriptionChange = (channelId: string, isSubscribed: boolean) => {
    if (!isSubscribed) {
      // Refresh subscriptions when unsubscribed
      refreshSubscriptions();
    }
  };

  const formatSubscriberCount = (count: number): string => {
    if (count >= 10000) {
      return `${(count / 10000).toFixed(1)}万`;
    }
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}千`;
    }
    return count.toString();
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4 w-1/3"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded mb-2 w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
        <div className="text-center">
          <div className="text-red-500 mb-2">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">加载失败</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={refreshSubscriptions}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition duration-200"
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  if (subscriptions.length === 0) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
        <div className="text-center">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">暂无订阅</h3>
          <p className="text-gray-600 mb-4">您还没有订阅任何播客频道</p>
          <Link
            to="/channels"
            className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition duration-200"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            发现频道
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">我的订阅</h2>
        {showManageButton && (
          <Link
            to="/profile?tab=subscriptions"
            className="text-primary-600 hover:text-primary-700 text-sm font-medium transition duration-200"
          >
            管理订阅
          </Link>
        )}
      </div>

      <div className={`space-y-4 ${compact ? 'space-y-3' : ''}`}>
        {displaySubscriptions.map((subscription) => (
          <div
            key={subscription.id}
            className={`flex items-center space-x-4 p-4 hover:bg-gray-50 rounded-lg transition duration-200 ${
              compact ? 'p-3' : ''
            }`}
          >
            {/* 频道头像 */}
            <Link
              to={`/channels/${subscription.channelId}`}
              className="flex-shrink-0"
            >
              {!imageErrors.has(subscription.channelId) ? (
                <img
                  src={subscription.channel.imageUrl}
                  alt={subscription.channel.title}
                  className={`rounded-lg object-cover ${compact ? 'w-10 h-10' : 'w-12 h-12'}`}
                  onError={() => handleImageError(subscription.channelId)}
                />
              ) : (
                <div className={`bg-gray-200 rounded-lg flex items-center justify-center ${compact ? 'w-10 h-10' : 'w-12 h-12'}`}>
                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a5 5 0 1110 0v6a3 3 0 01-3 3z" />
                  </svg>
                </div>
              )}
            </Link>

            {/* 频道信息 */}
            <div className="flex-1 min-w-0">
              <Link
                to={`/channels/${subscription.channelId}`}
                className="block"
              >
                <h3 className={`font-medium text-gray-900 hover:text-primary-600 transition duration-200 ${
                  compact ? 'text-sm' : 'text-base'
                }`}>
                  {subscription.channel.title}
                </h3>
                <p className={`text-gray-600 truncate ${compact ? 'text-xs' : 'text-sm'}`}>
                  {subscription.channel.description}
                </p>
                <div className={`flex items-center space-x-2 mt-1 ${compact ? 'text-xs' : 'text-sm'} text-gray-500`}>
                  <span className="px-2 py-1 bg-gray-100 rounded-full text-xs">
                    {subscription.channel.category}
                  </span>
                  {subscription.notifications && (
                    <span className="flex items-center text-xs text-green-600">
                      <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                      </svg>
                      通知
                    </span>
                  )}
                </div>
              </Link>
            </div>

            {/* 订阅按钮 */}
            <div className="flex-shrink-0">
              <SubscribeButton
                channel={{
                  id: subscription.channelId,
                  title: subscription.channel.title,
                  description: subscription.channel.description,
                  imageUrl: subscription.channel.imageUrl,
                  category: subscription.channel.category,
                }}
                isSubscribed={true}
                onSubscriptionChange={(isSubscribed) => 
                  handleSubscriptionChange(subscription.channelId, isSubscribed)
                }
                size={compact ? 'sm' : 'md'}
              />
            </div>
          </div>
        ))}
      </div>

      {/* 查看更多 */}
      {limit && subscriptions.length > limit && (
        <div className="mt-6 text-center">
          <Link
            to="/profile?tab=subscriptions"
            className="inline-flex items-center px-4 py-2 text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded-lg transition duration-200"
          >
            查看全部 {subscriptions.length} 个订阅
            <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      )}
    </div>
  );
};

export default SubscriptionList;