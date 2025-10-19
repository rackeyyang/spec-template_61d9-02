import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getChannelById } from '../services/channelService';
import { getEpisodes } from '../services/episodeService';
import { PodcastChannel, Episode } from '../types';
import EpisodeList from '../components/episodes/EpisodeList';

interface ChannelDetailState {
  channel: PodcastChannel | null;
  episodes: Episode[];
  loading: boolean;
  error: string | null;
  activeTab: 'episodes' | 'about' | 'comments';
  sortBy: string;
}

const ChannelDetailPage: React.FC = () => {
  const { channelId } = useParams<{ channelId: string }>();
  const { user } = useAuth();
  const [state, setState] = useState<ChannelDetailState>({
    channel: null,
    episodes: [],
    loading: true,
    error: null,
    activeTab: 'episodes',
    sortBy: 'newest',
  });

  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);

  useEffect(() => {
    const loadChannelData = async () => {
      if (!channelId) return;

      try {
        setState(prev => ({ ...prev, loading: true, error: null }));

        const [channelResponse, episodesResponse] = await Promise.all([
          getChannelById(channelId),
          getEpisodes(channelId, { limit: 10, sortBy: state.sortBy })
        ]);

        setState(prev => ({
          ...prev,
          channel: channelResponse,
          episodes: episodesResponse.episodes,
          loading: false,
        }));
      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load channel data',
        }));
      }
    };

    loadChannelData();
  }, [channelId, state.sortBy]);

  const handleTabChange = (tab: 'episodes' | 'about' | 'comments') => {
    setState(prev => ({ ...prev, activeTab: tab }));
  };

  const handleSortChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setState(prev => ({ ...prev, sortBy: event.target.value }));
  };

  const handleSubscribe = () => {
    setIsSubscribed(!isSubscribed);
  };

  const handleFavorite = () => {
    setIsFavorited(!isFavorited);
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

  if (state.loading) {
    return (
      <div className="bg-gray-50 min-h-screen">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="animate-pulse">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 mb-8">
              <div className="flex flex-col lg:flex-row lg:items-start lg:space-x-8">
                <div className="w-48 h-48 bg-gray-300 rounded-lg mb-6 lg:mb-0"></div>
                <div className="flex-1">
                  <div className="h-8 bg-gray-300 rounded mb-4 w-64"></div>
                  <div className="h-4 bg-gray-300 rounded mb-2 w-full"></div>
                  <div className="h-4 bg-gray-300 rounded mb-4 w-3/4"></div>
                  <div className="grid grid-cols-4 gap-6 mb-6">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="text-center">
                        <div className="h-6 bg-gray-300 rounded mb-2"></div>
                        <div className="h-4 bg-gray-300 rounded"></div>
                      </div>
                    ))}
                  </div>
                  <div className="flex space-x-4">
                    <div className="h-12 bg-gray-300 rounded w-32"></div>
                    <div className="h-12 bg-gray-300 rounded w-24"></div>
                    <div className="h-12 bg-gray-300 rounded w-24"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (state.error || !state.channel) {
    return (
      <div className="bg-gray-50 min-h-screen">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="text-center py-12">
            <div className="text-red-600 mb-4">
              <svg className="mx-auto h-12 w-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-lg font-medium">{state.error || 'Channel not found'}</p>
            </div>
            <Link
              to="/channels"
              className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors"
            >
              返回频道列表
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 text-gray-900">
      {/* Navigation Bar */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Link to="/" className="text-2xl font-bold text-primary-600">
                  🎧 播客FM
                </Link>
              </div>
            </div>
            
            {/* Navigation Menu */}
            <div className="hidden md:block">
              <div className="ml-10 flex items-baseline space-x-8">
                <Link to="/" className="text-gray-600 hover:text-primary-600 transition duration-200">
                  首页
                </Link>
                <Link to="/channels" className="text-primary-600 font-medium border-b-2 border-primary-600 pb-1">
                  频道
                </Link>
                <Link to="/categories" className="text-gray-600 hover:text-primary-600 transition duration-200">
                  分类
                </Link>
                <Link to="/trending" className="text-gray-600 hover:text-primary-600 transition duration-200">
                  排行榜
                </Link>
              </div>
            </div>
            
            {/* User Actions */}
            <div className="flex items-center space-x-4">
              {/* Search Box */}
              <div className="hidden md:block">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="搜索播客..."
                    className="w-64 px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition"
                  />
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                    </svg>
                  </div>
                </div>
              </div>
              
              {/* User Menu */}
              <div className="flex items-center space-x-3">
                {user ? (
                  <>
                    <button className="p-2 text-gray-600 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition duration-200">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                      </svg>
                    </button>
                    <div className="relative">
                      <button className="flex items-center space-x-2 p-2 text-gray-600 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition duration-200">
                        <img
                          src="/api/placeholder/32/32"
                          alt="用户头像"
                          className="w-8 h-8 rounded-full"
                        />
                        <span className="hidden md:block text-sm font-medium">{user.username}</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                        </svg>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="px-4 py-2 text-primary-600 font-medium hover:text-primary-700 transition duration-200"
                    >
                      登录
                    </Link>
                    <Link
                      to="/register"
                      className="px-6 py-2 bg-primary-500 text-white font-medium rounded-lg hover:bg-primary-600 hover:-translate-y-0.5 hover:shadow-lg transition transform duration-200 min-h-[44px] flex items-center"
                    >
                      注册
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Breadcrumb Navigation */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-3">
          <nav className="flex items-center space-x-2 text-sm">
            <Link to="/" className="text-gray-500 hover:text-primary-600 transition duration-200">
              首页
            </Link>
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
            </svg>
            <Link to="/channels" className="text-gray-500 hover:text-primary-600 transition duration-200">
              频道
            </Link>
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
            </svg>
            <span className="text-gray-900 font-medium">{state.channel.name}</span>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Channel Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-start lg:space-x-8">
            {/* Channel Cover */}
            <div className="flex-shrink-0 mb-6 lg:mb-0">
              <img
                src={state.channel.imageUrl}
                alt={state.channel.name}
                className="w-48 h-48 object-cover rounded-lg shadow-md"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = '/api/placeholder/300/300';
                }}
              />
            </div>
            
            {/* Channel Information */}
            <div className="flex-1">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between mb-4">
                <div>
                  <div className="flex items-center space-x-3 mb-3">
                    <span className="inline-block px-3 py-1 bg-primary-100 text-primary-700 text-sm font-medium rounded-full">
                      {state.channel.category}
                    </span>
                    <div className="flex items-center text-sm text-gray-500">
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path>
                      </svg>
                      已认证
                    </div>
                  </div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">{state.channel.name}</h1>
                  <p className="text-lg text-gray-600 mb-4 leading-relaxed">
                    {state.channel.description}
                  </p>
                </div>
              </div>
              
              {/* Statistics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    {formatSubscriberCount(state.channel.subscriberCount)}
                  </div>
                  <div className="text-sm text-gray-500">订阅者</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">128</div>
                  <div className="text-sm text-gray-500">节目</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">45万</div>
                  <div className="text-sm text-gray-500">总播放</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">每周</div>
                  <div className="text-sm text-gray-500">更新频率</div>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={handleSubscribe}
                  className={`flex-1 sm:flex-none px-8 py-3 font-medium rounded-lg hover:-translate-y-0.5 hover:shadow-lg transition transform duration-200 min-h-[48px] flex items-center justify-center ${
                    isSubscribed
                      ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      : 'bg-primary-500 text-white hover:bg-primary-600'
                  }`}
                >
                  {isSubscribed ? (
                    <>
                      <svg className="w-5 h-5 inline mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                      </svg>
                      已订阅
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                      </svg>
                      订阅频道
                    </>
                  )}
                </button>
                <button
                  onClick={handleFavorite}
                  className="flex-1 sm:flex-none px-6 py-3 border-2 border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 hover:border-gray-400 transition duration-200 min-h-[48px] flex items-center justify-center"
                >
                  <svg
                    className={`w-5 h-5 inline mr-2 ${isFavorited ? 'text-red-500' : ''}`}
                    fill={isFavorited ? 'currentColor' : 'none'}
                    stroke={isFavorited ? 'none' : 'currentColor'}
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                  </svg>
                  收藏
                </button>
                <button className="flex-1 sm:flex-none px-6 py-3 border-2 border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 hover:border-gray-400 transition duration-200 min-h-[48px] flex items-center justify-center">
                  <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"></path>
                  </svg>
                  分享
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              <button
                onClick={() => handleTabChange('episodes')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  state.activeTab === 'episodes'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                节目列表
              </button>
              <button
                onClick={() => handleTabChange('about')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  state.activeTab === 'about'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                频道介绍
              </button>
              <button
                onClick={() => handleTabChange('comments')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  state.activeTab === 'comments'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                评论区
              </button>
            </nav>
          </div>
          
          {/* Tab Content */}
          <div className="p-6">
            {state.activeTab === 'episodes' && (
              <>
                {/* Filter and Sort */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
                  <div className="mb-4 sm:mb-0">
                    <h2 className="text-xl font-semibold text-gray-900">最新节目</h2>
                    <p className="text-gray-600">共 {state.episodes.length} 个节目</p>
                  </div>
                  
                  <div className="flex space-x-3">
                    <select
                      value={state.sortBy}
                      onChange={handleSortChange}
                      className="appearance-none bg-white border border-gray-300 rounded-lg px-4 py-2 pr-8 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition"
                    >
                      <option value="newest">最新发布</option>
                      <option value="popular">最受欢迎</option>
                      <option value="duration">时长排序</option>
                    </select>
                  </div>
                </div>
                
                {/* Episodes List */}
                <div className="space-y-4">
                  {state.episodes.map((episode, index) => (
                    <div key={episode.id} className="flex items-start space-x-4 p-4 hover:bg-gray-50 rounded-lg transition duration-200 cursor-pointer group">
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
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-opacity flex items-center justify-center rounded-lg">
                          <button className="w-10 h-10 bg-white bg-opacity-90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <svg className="w-4 h-4 text-primary-600 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M8 5v14l11-7z"/>
                            </svg>
                          </button>
                        </div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-gray-900 mb-1 group-hover:text-primary-600 transition duration-200">
                              {episode.title}
                            </h3>
                            <p className="text-gray-600 text-sm mb-2 line-clamp-2">
                              {episode.description}
                            </p>
                            <div className="flex items-center space-x-4 text-sm text-gray-500">
                              <span>{formatDuration(episode.duration)}</span>
                              <span>{formatPlayCount(12000)} 播放</span>
                              <span>{formatTimeAgo(episode.publishedAt)}</span>
                              {index === 0 && (
                                <span className="inline-flex items-center px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path>
                                  </svg>
                                  最新
                                </span>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2 ml-4">
                            <button className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition duration-200">
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                              </svg>
                            </button>
                            <button className="p-2 text-gray-400 hover:text-primary-500 hover:bg-primary-50 rounded-lg transition duration-200">
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4"></path>
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* Load More */}
                <div className="text-center mt-8">
                  <button className="px-6 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition duration-200">
                    加载更多节目
                  </button>
                </div>
              </>
            )}

            {state.activeTab === 'about' && (
              <div className="prose max-w-none">
                <h3 className="text-lg font-semibold mb-4">关于频道</h3>
                <p className="text-gray-600 mb-4">{state.channel.description}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold mb-2">频道信息</h4>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li>分类: {state.channel.category}</li>
                      <li>创建时间: {new Date(state.channel.createdAt).toLocaleDateString()}</li>
                      <li>更新频率: 每周</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">联系方式</h4>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li>官方网站: {state.channel.websiteUrl || '暂无'}</li>
                      <li>RSS订阅: {state.channel.rssUrl || '暂无'}</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {state.activeTab === 'comments' && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-gray-600">评论功能即将上线</p>
              </div>
            )}
          </div>
        </div>

        {/* Related Channels */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">相关频道推荐</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Mock related channels */}
            {[
              { name: '商业洞察', subscribers: '8.5千', image: '/api/placeholder/80/80' },
              { name: '文化漫谈', subscribers: '6.8千', image: '/api/placeholder/80/80' },
              { name: '健康生活', subscribers: '9.2千', image: '/api/placeholder/80/80' },
            ].map((channel, index) => (
              <div key={index} className="flex items-center space-x-4 p-4 hover:bg-gray-50 rounded-lg transition duration-200 cursor-pointer">
                <img
                  src={channel.image}
                  alt={channel.name}
                  className="w-16 h-16 rounded-lg flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 mb-1">{channel.name}</h3>
                  <p className="text-sm text-gray-600 mb-2">{channel.subscribers} 订阅</p>
                  <button className="text-xs px-3 py-1 bg-primary-500 text-white rounded-full hover:bg-primary-600 transition duration-200">
                    订阅
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ChannelDetailPage;