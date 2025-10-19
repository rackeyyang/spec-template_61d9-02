import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getChannels } from '../services/channelService';
import { PodcastChannel } from '../types';
import ChannelCard from '../components/channels/ChannelCard';

interface ChannelsPageState {
  channels: PodcastChannel[];
  loading: boolean;
  error: string | null;
  currentPage: number;
  totalPages: number;
  total: number;
  category: string;
  sortBy: string;
  viewMode: 'grid' | 'list';
}

const ChannelsPage: React.FC = () => {
  const { user } = useAuth();
  const [state, setState] = useState<ChannelsPageState>({
    channels: [],
    loading: true,
    error: null,
    currentPage: 1,
    totalPages: 1,
    total: 0,
    category: '',
    sortBy: 'popular',
    viewMode: 'grid',
  });

  const categories = [
    { value: '', label: '所有分类' },
    { value: 'Technology', label: '科技' },
    { value: 'Business', label: '商业' },
    { value: 'Entertainment', label: '娱乐' },
    { value: 'Education', label: '教育' },
    { value: 'Health', label: '健康' },
    { value: 'Music', label: '音乐' },
  ];

  const sortOptions = [
    { value: 'popular', label: '最受欢迎' },
    { value: 'newest', label: '最新创建' },
    { value: 'updated', label: '最近更新' },
    { value: 'subscriber_count', label: '订阅最多' },
  ];

  const loadChannels = async (page: number = 1) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      const params: any = {
        page,
        limit: 12,
        sortBy: state.sortBy,
      };

      if (state.category) {
        params.category = state.category;
      }

      const response = await getChannels(params);

      setState(prev => ({
        ...prev,
        channels: response.channels,
        currentPage: response.page,
        totalPages: response.totalPages,
        total: response.total,
        loading: false,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: 'Failed to load channels',
      }));
    }
  };

  useEffect(() => {
    loadChannels();
  }, [state.category, state.sortBy]);

  const handleCategoryChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setState(prev => ({ ...prev, category: event.target.value, currentPage: 1 }));
  };

  const handleSortChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setState(prev => ({ ...prev, sortBy: event.target.value, currentPage: 1 }));
  };

  const handleViewModeChange = (mode: 'grid' | 'list') => {
    setState(prev => ({ ...prev, viewMode: mode }));
  };

  const handlePageChange = (page: number) => {
    setState(prev => ({ ...prev, currentPage: page }));
    loadChannels(page);
  };

  const getCategoryColor = (category: string): string => {
    const colors: { [key: string]: string } = {
      'Technology': 'bg-primary-100 text-primary-700',
      'Business': 'bg-green-100 text-green-700',
      'Entertainment': 'bg-purple-100 text-purple-700',
      'Education': 'bg-blue-100 text-blue-700',
      'Health': 'bg-orange-100 text-orange-700',
      'Music': 'bg-pink-100 text-pink-700',
      'History': 'bg-yellow-100 text-yellow-700',
    };
    return colors[category] || 'bg-gray-100 text-gray-700';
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
            
            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <button className="p-2 rounded-md text-gray-600 hover:text-primary-600 hover:bg-gray-100 transition duration-200">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Page Title and Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
          <div className="mb-4 lg:mb-0">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">播客频道</h1>
            <p className="text-gray-600">发现优质播客内容，找到你感兴趣的频道</p>
          </div>
          
          {/* Filters and Sorting */}
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Category Filter */}
            <div className="relative">
              <select
                value={state.category}
                onChange={handleCategoryChange}
                className="appearance-none bg-white border border-gray-300 rounded-lg px-4 py-2 pr-8 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition min-w-[140px]"
              >
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
            </div>
            
            {/* Sort Options */}
            <div className="relative">
              <select
                value={state.sortBy}
                onChange={handleSortChange}
                className="appearance-none bg-white border border-gray-300 rounded-lg px-4 py-2 pr-8 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition min-w-[140px]"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
            </div>
            
            {/* View Toggle */}
            <div className="flex border border-gray-300 rounded-lg overflow-hidden">
              <button
                onClick={() => handleViewModeChange('grid')}
                className={`px-3 py-2 transition duration-200 ${
                  state.viewMode === 'grid'
                    ? 'bg-primary-500 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path>
                </svg>
              </button>
              <button
                onClick={() => handleViewModeChange('list')}
                className={`px-3 py-2 transition duration-200 ${
                  state.viewMode === 'list'
                    ? 'bg-primary-500 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Channels Grid/List */}
        {state.loading ? (
          <div className={state.viewMode === 'grid' 
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
            : 'space-y-4'
          }>
            {[...Array(12)].map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm animate-pulse">
                <div className="w-full h-48 bg-gray-300 rounded-lg mb-4"></div>
                <div className="h-4 bg-gray-300 rounded mb-2"></div>
                <div className="h-3 bg-gray-300 rounded mb-3"></div>
                <div className="flex justify-between mb-4">
                  <div className="h-3 bg-gray-300 rounded w-16"></div>
                  <div className="h-3 bg-gray-300 rounded w-16"></div>
                </div>
                <div className="h-8 bg-gray-300 rounded"></div>
              </div>
            ))}
          </div>
        ) : state.error ? (
          <div className="text-center py-12">
            <div className="text-red-600 mb-4">
              <svg className="mx-auto h-12 w-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-lg font-medium">{state.error}</p>
            </div>
            <button
              onClick={() => loadChannels()}
              className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors"
            >
              重试
            </button>
          </div>
        ) : (
          <div className={state.viewMode === 'grid' 
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
            : 'space-y-4'
          }>
            {state.channels.map((channel) => (
              <div key={channel.id} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition duration-200 group cursor-pointer">
                <div className="relative mb-4">
                  <img
                    src={channel.imageUrl}
                    alt={channel.name}
                    className="w-full h-48 object-cover rounded-lg"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = '/api/placeholder/300/300';
                    }}
                  />
                  <div className="absolute top-3 right-3">
                    <button className="w-8 h-8 bg-white bg-opacity-90 rounded-full flex items-center justify-center hover:bg-opacity-100 transition duration-200">
                      <svg className="w-4 h-4 text-gray-600 hover:text-red-500 transition duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                      </svg>
                    </button>
                  </div>
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-opacity flex items-center justify-center rounded-lg">
                    <button className="w-16 h-16 bg-white bg-opacity-90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <svg className="w-6 h-6 text-primary-600 ml-1" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z"/>
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="mb-3">
                  <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(channel.category)}`}>
                    {channel.category}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{channel.name}</h3>
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{channel.description}</p>
                <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                  <div className="flex items-center space-x-4">
                    <span>{formatSubscriberCount(channel.subscriberCount)} 订阅</span>
                    <span>128 节目</span>
                  </div>
                  <span>每周更新</span>
                </div>
                <button className="w-full px-4 py-2 bg-primary-500 text-white font-medium rounded-lg hover:bg-primary-600 transition duration-200 min-h-[40px]">
                  订阅频道
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!state.loading && !state.error && state.totalPages > 1 && (
          <div className="flex items-center justify-between mt-12">
            <div className="text-sm text-gray-500">
              显示 {(state.currentPage - 1) * 12 + 1}-{Math.min(state.currentPage * 12, state.total)} 个，共 {state.total} 个频道
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(state.currentPage - 1)}
                disabled={state.currentPage <= 1}
                className="px-3 py-2 border border-gray-300 rounded-lg text-gray-500 hover:bg-gray-50 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                上一页
              </button>
              
              <div className="flex space-x-1">
                {Array.from({ length: Math.min(5, state.totalPages) }, (_, i) => {
                  const pageNumber = Math.max(1, Math.min(state.totalPages - 4, state.currentPage - 2)) + i;
                  if (pageNumber > state.totalPages) return null;
                  
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => handlePageChange(pageNumber)}
                      className={`px-3 py-2 rounded-lg ${
                        pageNumber === state.currentPage
                          ? 'bg-primary-500 text-white'
                          : 'border border-gray-300 text-gray-700 hover:bg-gray-50 transition duration-200'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                })}
                {state.totalPages > 5 && state.currentPage < state.totalPages - 2 && (
                  <>
                    <span className="px-3 py-2 text-gray-500">...</span>
                    <button
                      onClick={() => handlePageChange(state.totalPages)}
                      className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition duration-200"
                    >
                      {state.totalPages}
                    </button>
                  </>
                )}
              </div>
              
              <button
                onClick={() => handlePageChange(state.currentPage + 1)}
                disabled={state.currentPage >= state.totalPages}
                className="px-3 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                下一页
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ChannelsPage;