import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useFavorites } from '../../hooks/useFavorites';
import { toast } from 'react-hot-toast';

interface Episode {
  id: string;
  title: string;
  description?: string;
  audioUrl?: string;
  duration?: number;
  channelId?: string;
}

interface FavoriteButtonProps {
  episode: Episode;
  isFavorited: boolean;
  onFavoriteChange?: (isFavorited: boolean) => void;
  onAuthRequired?: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showTooltip?: boolean;
  disabled?: boolean;
}

const FavoriteButton: React.FC<FavoriteButtonProps> = ({
  episode,
  isFavorited,
  onFavoriteChange,
  onAuthRequired,
  className = '',
  size = 'md',
  showTooltip = false,
  disabled = false,
}) => {
  const { isAuthenticated } = useAuth();
  const { addToFavorites, removeFromFavoritesByEpisode } = useFavorites();
  const [loading, setLoading] = useState(false);
  const [showTooltipState, setShowTooltipState] = useState(false);

  const sizeClasses = {
    sm: 'p-1',
    md: 'p-2',
    lg: 'p-3',
  };

  const iconSizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  const handleClick = async () => {
    if (!episode.id) {
      toast.error('节目信息无效');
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
      if (isFavorited) {
        // Remove from favorites
        await removeFromFavoritesByEpisode(episode.id);
        onFavoriteChange?.(false);
        toast.success('已从收藏中移除');
      } else {
        // Add to favorites
        try {
          await addToFavorites({ episodeId: episode.id });
          onFavoriteChange?.(true);
          toast.success('已添加到收藏');
        } catch (error: any) {
          // Handle duplicate favorite gracefully
          if (error.message.includes('already favorited') || error.message.includes('409')) {
            onFavoriteChange?.(true);
            toast.success('已添加到收藏');
          } else {
            throw error;
          }
        }
      }
    } catch (error: any) {
      const action = isFavorited ? '取消收藏' : '收藏';
      
      // Handle not favorited gracefully
      if (!isFavorited && (error.message.includes('not in favorites') || error.message.includes('404'))) {
        onFavoriteChange?.(false);
        toast.success('已从收藏中移除');
      } else {
        toast.error(`${action}失败: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClick();
    }
  };

  const buttonClasses = `
    ${sizeClasses[size]}
    rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500
    ${isFavorited
      ? 'text-red-500 hover:bg-red-50 hover:text-red-600'
      : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
    }
    ${loading || disabled 
      ? 'opacity-50 cursor-not-allowed' 
      : 'cursor-pointer'
    }
    ${className}
  `.trim();

  const iconClasses = `
    ${iconSizeClasses[size]}
    transition-colors duration-200
    ${loading ? 'animate-pulse' : ''}
  `;

  const tooltipText = isFavorited ? '取消收藏此节目' : '收藏此节目';

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onMouseEnter={() => showTooltip && setShowTooltipState(true)}
        onMouseLeave={() => showTooltip && setShowTooltipState(false)}
        disabled={loading || disabled}
        className={buttonClasses}
        aria-label={`${isFavorited ? '取消收藏' : '收藏'} ${episode.title}`}
        aria-disabled={loading || disabled}
      >
        {isFavorited ? (
          // Filled heart
          <svg 
            className={iconClasses} 
            fill="currentColor" 
            viewBox="0 0 20 20"
          >
            <path 
              fillRule="evenodd" 
              d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" 
              clipRule="evenodd" 
            />
          </svg>
        ) : (
          // Heart outline
          <svg 
            className={iconClasses} 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth="2" 
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" 
            />
          </svg>
        )}
      </button>

      {/* Tooltip */}
      {showTooltip && showTooltipState && (
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded whitespace-nowrap z-10">
          {tooltipText}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-2 border-r-2 border-t-2 border-transparent border-t-gray-900"></div>
        </div>
      )}
    </div>
  );
};

export default FavoriteButton;