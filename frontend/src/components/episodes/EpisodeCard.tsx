import React, { useState, useEffect } from 'react';
import { Episode } from '../../types';
import FavoriteButton from '../ui/FavoriteButton';
import { useFavorites } from '../../hooks/useFavorites';

interface EpisodeCardProps {
  episode: Episode;
  onPlay?: (episode: Episode) => void;
  onFavorite?: (episode: Episode) => void;
  showChannel?: boolean;
  layout?: 'horizontal' | 'vertical';
  className?: string;
  isFavorited?: boolean;
  onFavoriteChange?: (isFavorited: boolean) => void;
}

const EpisodeCard: React.FC<EpisodeCardProps> = ({
  episode,
  onPlay,
  onFavorite,
  showChannel = true,
  layout = 'horizontal',
  className = '',
  isFavorited: initialIsFavorited,
  onFavoriteChange,
}) => {
  const { checkFavoriteStatus } = useFavorites();
  const [isFavorited, setIsFavorited] = useState(initialIsFavorited ?? false);

  // Check favorite status on mount if not provided
  useEffect(() => {
    if (initialIsFavorited === undefined) {
      checkFavoriteStatus(episode.id).then(setIsFavorited);
    }
  }, [episode.id, initialIsFavorited, checkFavoriteStatus]);
  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}分钟`;
  };

  const formatPlayCount = (count: number): string => {
    if (count >= 10000) {
      return `${(count / 10000).toFixed(1)}万`;
    }
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}千`;
    }
    return count.toString();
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

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onPlay) {
      onPlay(episode);
    }
  };

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onFavorite) {
      onFavorite(episode);
    }
  };

  const handleFavoriteChange = (newIsFavorited: boolean) => {
    setIsFavorited(newIsFavorited);
    onFavoriteChange?.(newIsFavorited);
  };

  if (layout === 'vertical') {
    return (
      <div className={`bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition duration-200 group cursor-pointer ${className}`}>
        <div className="relative mb-4">
          <img
            src={episode.channel.imageUrl}
            alt={episode.title}
            className="w-full h-48 object-cover rounded-lg"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = '/api/placeholder/300/300';
            }}
          />
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-opacity flex items-center justify-center rounded-lg">
            <button
              onClick={handlePlayClick}
              className="w-16 h-16 bg-white bg-opacity-90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <svg className="w-6 h-6 text-primary-600 ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
            </button>
          </div>
        </div>
        
        {showChannel && (
          <div className="mb-3">
            <span className="text-sm text-gray-600">{episode.channel.name}</span>
          </div>
        )}
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2 group-hover:text-primary-600 transition duration-200">
          {episode.title}
        </h3>
        
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">
          {episode.description}
        </p>
        
        <div className="flex items-center justify-between text-sm text-gray-500">
          <div className="flex items-center space-x-4">
            <span>{formatDuration(episode.duration)}</span>
            <span>{formatPlayCount(12000)} 播放</span>
          </div>
          <div className="flex items-center space-x-2">
            <span>{formatTimeAgo(episode.publishedAt)}</span>
            <FavoriteButton
              episode={{
                id: episode.id,
                title: episode.title,
                description: episode.description,
                audioUrl: episode.audioUrl,
                duration: episode.duration,
                channelId: episode.channel?.id,
              }}
              isFavorited={isFavorited}
              onFavoriteChange={handleFavoriteChange}
              size="sm"
            />
          </div>
        </div>
      </div>
    );
  }

  // Horizontal layout (default)
  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition duration-200 ${className}`}>
      <div className="flex space-x-4">
        <div className="relative flex-shrink-0">
          <img
            src={episode.channel.imageUrl}
            alt={episode.title}
            className="w-20 h-20 rounded-lg"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = '/api/placeholder/120/120';
            }}
          />
          <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-30 transition-opacity flex items-center justify-center rounded-lg group">
            <button
              onClick={handlePlayClick}
              className="w-10 h-10 bg-white bg-opacity-90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <svg className="w-4 h-4 text-primary-600 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
            </button>
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-1 hover:text-primary-600 transition duration-200">
                {episode.title}
              </h3>
              
              {showChannel && (
                <p className="text-sm text-gray-600 mb-2">
                  {episode.channel.name} · {formatDuration(episode.duration)}
                </p>
              )}
              
              <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                {episode.description}
              </p>
              
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <span>{formatPlayCount(12000)} 播放</span>
                <span>{formatTimeAgo(episode.publishedAt)}</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 ml-4">
              <FavoriteButton
                episode={{
                  id: episode.id,
                  title: episode.title,
                  description: episode.description,
                  audioUrl: episode.audioUrl,
                  duration: episode.duration,
                  channelId: episode.channel?.id,
                }}
                isFavorited={isFavorited}
                onFavoriteChange={handleFavoriteChange}
                size="md"
                showTooltip
              />
              
              <button
                onClick={handlePlayClick}
                className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition duration-200"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EpisodeCard;