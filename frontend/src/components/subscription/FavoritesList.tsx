import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFavorites } from '../../hooks/useFavorites';
import { Favorite } from '../../services/favoriteService';
import FavoriteButton from '../ui/FavoriteButton';

interface FavoritesListProps {
  favorites?: Favorite[];
  loading?: boolean;
  error?: string | null;
  showManageButton?: boolean;
  compact?: boolean;
  limit?: number;
  className?: string;
}

const FavoritesList: React.FC<FavoritesListProps> = ({
  favorites: externalFavorites,
  loading: externalLoading,
  error: externalError,
  showManageButton = true,
  compact = false,
  limit,
  className = '',
}) => {
  const {
    favorites: hookFavorites,
    loading: hookLoading,
    error: hookError,
    refreshFavorites,
  } = useFavorites();

  const [imageErrors, setImageErrors] = useState<Set<string>>(new Set());

  // Use external data if provided, otherwise use hook data
  const favorites = externalFavorites || hookFavorites;
  const loading = externalLoading !== undefined ? externalLoading : hookLoading;
  const error = externalError !== undefined ? externalError : hookError;

  const displayFavorites = limit ? favorites.slice(0, limit) : favorites;

  const handleImageError = (episodeId: string) => {
    setImageErrors(prev => new Set(prev).add(episodeId));
  };

  const handleFavoriteChange = (episodeId: string, isFavorited: boolean) => {
    if (!isFavorited) {
      // Refresh favorites when unfavorited
      refreshFavorites();
    }
  };

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      const remainingMinutes = minutes % 60;
      return `${hours}:${remainingMinutes.toString().padStart(2, '0')}:00`;
    }
    return `${minutes}分钟`;
  };

  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffInDays === 0) return '今天';
    if (diffInDays === 1) return '1天前';
    if (diffInDays < 7) return `${diffInDays}天前`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)}周前`;
    return `${Math.floor(diffInDays / 30)}个月前`;
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4 w-1/3"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gray-200 rounded-lg"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded mb-2 w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded mb-1 w-1/2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/3"></div>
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
            onClick={refreshFavorites}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition duration-200"
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  if (favorites.length === 0) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
        <div className="text-center">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">暂无收藏</h3>
          <p className="text-gray-600 mb-4">您还没有收藏任何节目</p>
          <Link
            to="/channels"
            className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition duration-200"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            发现节目
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">我的收藏</h2>
        {showManageButton && (
          <Link
            to="/profile?tab=favorites"
            className="text-primary-600 hover:text-primary-700 text-sm font-medium transition duration-200"
          >
            管理收藏
          </Link>
        )}
      </div>

      <div className={`space-y-4 ${compact ? 'space-y-3' : ''}`}>
        {displayFavorites.map((favorite) => (
          <div
            key={favorite.id}
            className={`flex items-start space-x-4 p-4 hover:bg-gray-50 rounded-lg transition duration-200 ${
              compact ? 'p-3' : ''
            }`}
          >
            {/* 节目封面 */}
            <div className="flex-shrink-0 relative group">
              {!imageErrors.has(favorite.episodeId) ? (
                <img
                  src={favorite.episode.channel.imageUrl}
                  alt={favorite.episode.title}
                  className={`rounded-lg object-cover ${compact ? 'w-12 h-12' : 'w-16 h-16'}`}
                  onError={() => handleImageError(favorite.episodeId)}
                />
              ) : (
                <div className={`bg-gray-200 rounded-lg flex items-center justify-center ${compact ? 'w-12 h-12' : 'w-16 h-16'}`}>
                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a5 5 0 1110 0v6a3 3 0 01-3 3z" />
                  </svg>
                </div>
              )}
              
              {/* 播放按钮覆盖层 */}
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-opacity flex items-center justify-center rounded-lg">
                <button className="w-8 h-8 bg-white bg-opacity-90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <svg className="w-4 h-4 text-primary-600 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                </button>
              </div>
            </div>

            {/* 节目信息 */}
            <div className="flex-1 min-w-0">
              <h3 className={`font-medium text-gray-900 hover:text-primary-600 transition duration-200 line-clamp-2 ${
                compact ? 'text-sm' : 'text-base'
              }`}>
                {favorite.episode.title}
              </h3>
              
              <p className={`text-gray-600 mt-1 ${compact ? 'text-xs' : 'text-sm'}`}>
                <Link
                  to={`/channels/${favorite.episode.channelId}`}
                  className="hover:text-primary-600 transition duration-200"
                >
                  {favorite.episode.channel.title}
                </Link>
              </p>
              
              <p className={`text-gray-600 mt-1 line-clamp-2 ${compact ? 'text-xs' : 'text-sm'}`}>
                {favorite.episode.description}
              </p>
              
              <div className={`flex items-center space-x-3 mt-2 ${compact ? 'text-xs' : 'text-sm'} text-gray-500`}>
                <span>{formatDuration(favorite.episode.duration)}</span>
                <span>•</span>
                <span>{formatTimeAgo(favorite.episode.publishedAt)}</span>
                <span>•</span>
                <span className="px-2 py-1 bg-gray-100 rounded-full text-xs">
                  {favorite.episode.channel.category}
                </span>
              </div>
            </div>

            {/* 收藏按钮 */}
            <div className="flex-shrink-0 flex items-start pt-1">
              <FavoriteButton
                episode={{
                  id: favorite.episodeId,
                  title: favorite.episode.title,
                  description: favorite.episode.description,
                  audioUrl: favorite.episode.audioUrl,
                  duration: favorite.episode.duration,
                  channelId: favorite.episode.channelId,
                }}
                isFavorited={true}
                onFavoriteChange={(isFavorited) => 
                  handleFavoriteChange(favorite.episodeId, isFavorited)
                }
                size={compact ? 'sm' : 'md'}
                showTooltip
              />
            </div>
          </div>
        ))}
      </div>

      {/* 查看更多 */}
      {limit && favorites.length > limit && (
        <div className="mt-6 text-center">
          <Link
            to="/profile?tab=favorites"
            className="inline-flex items-center px-4 py-2 text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded-lg transition duration-200"
          >
            查看全部 {favorites.length} 个收藏
            <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      )}
    </div>
  );
};

export default FavoritesList;