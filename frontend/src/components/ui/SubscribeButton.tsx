import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../hooks/useSubscription';
import { toast } from 'react-hot-toast';

interface Channel {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  category?: string;
}

interface SubscribeButtonProps {
  channel: Channel;
  isSubscribed: boolean;
  onSubscriptionChange?: (isSubscribed: boolean) => void;
  onAuthRequired?: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
}

const SubscribeButton: React.FC<SubscribeButtonProps> = ({
  channel,
  isSubscribed,
  onSubscriptionChange,
  onAuthRequired,
  className = '',
  size = 'md',
  disabled = false,
}) => {
  const { isAuthenticated } = useAuth();
  const { subscribe, unsubscribeByChannel } = useSubscription();
  const [loading, setLoading] = useState(false);

  const sizeClasses = {
    sm: 'px-3 py-1 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  const handleClick = async () => {
    if (!channel.id) {
      toast.error('频道信息无效');
      return;
    }

    if (!isAuthenticated) {
      if (onAuthRequired) {
        onAuthRequired();
      } else {
        toast.error('请先登录');
      }
      return;
    }

    if (loading || disabled) return;

    setLoading(true);

    try {
      if (isSubscribed) {
        // Unsubscribe
        await unsubscribeByChannel(channel.id);
        onSubscriptionChange?.(false);
        toast.success('取消订阅成功');
      } else {
        // Subscribe
        await subscribe({
          channelId: channel.id,
          notifications: true,
        });
        onSubscriptionChange?.(true);
        toast.success('订阅成功');
      }
    } catch (error: any) {
      const action = isSubscribed ? '取消订阅' : '订阅';
      toast.error(`${action}失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  const buttonText = loading 
    ? '处理中...' 
    : isSubscribed 
      ? '已订阅' 
      : '订阅';

  const buttonClasses = `
    ${sizeClasses[size]}
    font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2
    ${isSubscribed
      ? 'bg-gray-500 text-white hover:bg-gray-600 focus:ring-gray-500'
      : 'bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-500'
    }
    ${loading || disabled 
      ? 'opacity-50 cursor-not-allowed' 
      : 'cursor-pointer hover:shadow-md'
    }
    ${className}
  `.trim();

  return (
    <button
      type="button"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      disabled={loading || disabled}
      className={buttonClasses}
      aria-label={`${isSubscribed ? '取消订阅' : '订阅'} ${channel.title}`}
    >
      {!loading && (
        <span className="flex items-center space-x-2">
          {isSubscribed ? (
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          )}
          <span>{buttonText}</span>
        </span>
      )}
      
      {loading && (
        <span className="flex items-center space-x-2">
          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span>{buttonText}</span>
        </span>
      )}
    </button>
  );
};

export default SubscribeButton;