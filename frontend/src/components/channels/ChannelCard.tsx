import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Channel } from '../../types';
import { channelService } from '../../services/channelService';
import SubscribeButton from '../ui/SubscribeButton';

interface ChannelCardProps {
  channel: Channel;
  showSubscribeButton?: boolean;
  isSubscribed?: boolean;
  onSubscriptionChange?: (channelId: string, isSubscribed: boolean) => void;
  showDate?: boolean;
  compact?: boolean;
  className?: string;
}

const ChannelCard: React.FC<ChannelCardProps> = ({
  channel,
  showSubscribeButton = false,
  isSubscribed = false,
  onSubscriptionChange,
  showDate = false,
  compact = false,
  className = '',
}) => {
  const [imageError, setImageError] = useState(false);

  const handleSubscriptionChange = (newIsSubscribed: boolean) => {
    onSubscriptionChange?.(channel.id, newIsSubscribed);
  };

  const handleImageError = () => {
    setImageError(true);
  };

  const getCategoryDisplayName = (category: string): string => {
    const categoryMap: Record<string, string> = {
      technology: '科技',
      business: '商业',
      education: '教育',
      entertainment: '娱乐',
      news: '新闻',
      health: '健康',
      science: '科学',
      arts: '艺术',
      sports: '体育',
      music: '音乐',
      comedy: '喜剧',
      history: '历史',
      politics: '政治',
      religion: '宗教',
      society: '社会',
      'true-crime': '真实犯罪',
      fiction: '小说',
      'self-improvement': '自我提升',
      travel: '旅行',
      food: '美食',
    };
    
    return categoryMap[category] || category;
  };

  const formatSubscriberCount = (count: number): string => {
    return channelService.formatSubscriberCount(count);
  };

  const formatEpisodeCount = (count: number): string => {
    return channelService.formatEpisodeCount(count);
  };

  const isNewChannel = (): boolean => {
    const createdAt = new Date(channel.createdAt);
    const now = new Date();
    const daysDiff = (now.getTime() - createdAt.getTime()) / (1000 * 3600 * 24);
    return daysDiff <= 30; // 30天内创建的频道显示"新"标签
  };

  const truncateDescription = (text: string, maxLength = 120): string => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + '...';
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
    });
  };

  return (
    <div className={`group ${className}`}>
      <Link
        to={`/channels/${channel.id}`}
        className={`block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden transition-all duration-200 hover:shadow-md hover:-translate-y-1 ${
          compact ? 'flex flex-row' : 'flex flex-col'
        }`}
        aria-label={`查看频道：${channel.title}`}
      >
        {/* 封面图片 */}
        <div className={`relative ${compact ? 'w-24 h-24 flex-shrink-0' : 'w-full h-48'}`}>
          {!imageError ? (
            <img
              src={channel.coverImageUrl || ''}
              alt={channel.title}
              className="w-full h-full object-cover"
              onError={handleImageError}
            />
          ) : (
            <div className="w-full h-full bg-gray-200 flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a5 5 0 1110 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
          )}
          
          {/* 分类标签 */}
          <div className="absolute top-2 left-2">
            <span className="px-2 py-1 bg-black bg-opacity-60 text-white text-xs rounded-full">
              {getCategoryDisplayName(channel.category)}
            </span>
          </div>
          
          {/* 新频道标签 */}
          {isNewChannel() && (
            <div className="absolute top-2 right-2">
              <span className="px-2 py-1 bg-red-500 text-white text-xs rounded-full font-medium">
                新
              </span>
            </div>
          )}
        </div>

        {/* 频道信息 */}
        <div className={`p-4 flex-1 ${compact ? 'flex flex-col justify-between' : ''}`}>
          <div>
            <h3 className={`font-semibold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors ${
              compact ? 'text-sm' : 'text-lg'
            }`}>
              {channel.title}
            </h3>
            
            <p className={`text-gray-600 mb-3 ${compact ? 'text-xs' : 'text-sm'}`}>
              {truncateDescription(channel.description, compact ? 60 : 120)}
            </p>
            
            <div className={`text-gray-500 mb-3 ${compact ? 'text-xs' : 'text-sm'}`}>
              <p className="font-medium">{channel.authorName}</p>
              {showDate && (
                <p className="text-xs text-gray-400 mt-1">
                  {formatDate(channel.createdAt)}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className={`flex items-center space-x-4 text-gray-500 ${compact ? 'text-xs' : 'text-sm'}`}>
              <span className="flex items-center">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                {formatSubscriberCount(channel.subscriberCount)} 订阅者
              </span>
              <span className="flex items-center">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a5 5 0 1110 0v6a3 3 0 01-3 3z" />
                </svg>
                {formatEpisodeCount(channel.episodeCount)}
              </span>
            </div>

            {/* 订阅按钮 */}
            {showSubscribeButton && (
              <div onClick={(e) => e.stopPropagation()}>
                <SubscribeButton
                  channel={{
                    id: channel.id,
                    title: channel.title,
                    description: channel.description,
                    imageUrl: channel.coverImageUrl,
                    category: channel.category,
                  }}
                  isSubscribed={isSubscribed}
                  onSubscriptionChange={handleSubscriptionChange}
                  size="sm"
                />
              </div>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
};

export default ChannelCard;