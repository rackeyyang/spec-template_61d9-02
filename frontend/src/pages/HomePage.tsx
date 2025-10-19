import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getChannels } from '../services/channelService';
import { getEpisodes } from '../services/episodeService';
import { PodcastChannel, Episode } from '../types';
import ChannelCard from '../components/channels/ChannelCard';

interface HomePageState {
  featuredChannels: PodcastChannel[];
  popularEpisodes: Episode[];
  loading: boolean;
  error: string | null;
}

const HomePage: React.FC = () => {
  const { user } = useAuth();
  const [state, setState] = useState<HomePageState>({
    featuredChannels: [],
    popularEpisodes: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        setState(prev => ({ ...prev, loading: true, error: null }));

        // Load featured channels and popular episodes in parallel
        const [channelsResponse, episodesResponse] = await Promise.all([
          getChannels({ limit: 4, sortBy: 'subscriber_count' }),
          getEpisodes(undefined, { limit: 4, sortBy: 'play_count' })
        ]);

        setState(prev => ({
          ...prev,
          featuredChannels: channelsResponse.channels,
          popularEpisodes: episodesResponse.episodes,
          loading: false,
        }));
      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load homepage data',
        }));
      }
    };

    loadHomeData();
  }, []);

  const formatPlayCount = (count: number): string => {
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

  const categories = [
    { name: '科技', emoji: '💻', count: 128 },
    { name: '商业', emoji: '💼', count: 95 },
    { name: '娱乐', emoji: '🎭', count: 156 },
    { name: '教育', emoji: '📚', count: 87 },
    { name: '健康', emoji: '🏃‍♂️', count: 73 },
    { name: '音乐', emoji: '🎵', count: 64 },
  ];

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
                <Link to="/" className="text-primary-600 font-medium border-b-2 border-primary-600 pb-1">
                  首页
                </Link>
                <Link to="/channels" className="text-gray-600 hover:text-primary-600 transition duration-200">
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
              
              {/* Login/Register Buttons */}
              <div className="flex items-center space-x-3">
                {user ? (
                  <Link
                    to="/profile"
                    className="px-4 py-2 text-primary-600 font-medium hover:text-primary-700 transition duration-200"
                  >
                    个人中心
                  </Link>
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
        {/* Hero Section */}
        <section className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-2xl p-8 md:p-12 text-white mb-12">
          <div className="max-w-4xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">
              发现你喜欢的播客
            </h1>
            <p className="text-xl md:text-2xl text-primary-100 mb-8 leading-relaxed">
              汇聚全球优质播客内容，随时随地享受知识与娱乐
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                to="/channels"
                className="px-8 py-4 bg-white text-primary-600 font-semibold rounded-lg hover:bg-gray-50 hover:-translate-y-1 hover:shadow-xl transition transform duration-200 min-h-[56px] flex items-center justify-center"
              >
                开始探索
              </Link>
              <Link
                to="/about"
                className="px-8 py-4 border-2 border-white text-white font-semibold rounded-lg hover:bg-white hover:text-primary-600 transition duration-200 min-h-[56px] flex items-center justify-center"
              >
                了解更多
              </Link>
            </div>
          </div>
        </section>

        {/* Featured Channels */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-gray-900">推荐频道</h2>
            <Link
              to="/channels"
              className="text-primary-600 font-medium hover:text-primary-700 transition duration-200"
            >
              查看全部 →
            </Link>
          </div>
          
          {state.loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm animate-pulse">
                  <div className="w-full h-48 bg-gray-300 rounded-lg mb-4"></div>
                  <div className="h-4 bg-gray-300 rounded mb-2"></div>
                  <div className="h-3 bg-gray-300 rounded mb-3"></div>
                  <div className="flex justify-between">
                    <div className="h-3 bg-gray-300 rounded w-16"></div>
                    <div className="h-3 bg-gray-300 rounded w-16"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {state.featuredChannels.map((channel) => (
                <ChannelCard key={channel.id} channel={channel} />
              ))}
            </div>
          )}
        </section>

        {/* Popular Episodes */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-gray-900">热门节目</h2>
            <Link
              to="/episodes"
              className="text-primary-600 font-medium hover:text-primary-700 transition duration-200"
            >
              查看全部 →
            </Link>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {state.loading ? (
              [...Array(4)].map((_, i) => (
                <div key={i} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm animate-pulse">
                  <div className="flex space-x-4">
                    <div className="w-20 h-20 bg-gray-300 rounded-lg flex-shrink-0"></div>
                    <div className="flex-1 min-w-0">
                      <div className="h-4 bg-gray-300 rounded mb-2"></div>
                      <div className="h-3 bg-gray-300 rounded mb-2 w-32"></div>
                      <div className="h-3 bg-gray-300 rounded mb-3"></div>
                      <div className="flex justify-between">
                        <div className="h-3 bg-gray-300 rounded w-24"></div>
                        <div className="w-8 h-8 bg-gray-300 rounded-lg"></div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              state.popularEpisodes.map((episode) => (
                <div key={episode.id} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition duration-200">
                  <div className="flex space-x-4">
                    <img
                      src={episode.channel.imageUrl}
                      alt={episode.title}
                      className="w-20 h-20 rounded-lg flex-shrink-0"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = '/api/placeholder/80/80';
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">{episode.title}</h3>
                      <p className="text-sm text-gray-600 mb-2">
                        {episode.channel.name} · {formatDuration(episode.duration)}
                      </p>
                      <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                        {episode.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4 text-sm text-gray-500">
                          <span>{formatPlayCount(12000)} 播放</span>
                          <span>{formatTimeAgo(episode.publishedAt)}</span>
                        </div>
                        <button className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition duration-200">
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Categories */}
        <section className="mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">热门分类</h2>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {categories.map((category) => (
              <Link
                key={category.name}
                to={`/categories/${category.name}`}
                className="bg-white border border-gray-200 rounded-lg p-6 text-center hover:shadow-md hover:-translate-y-1 transition duration-200 group"
              >
                <div className="text-4xl mb-3">{category.emoji}</div>
                <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition duration-200">
                  {category.name}
                </h3>
                <p className="text-sm text-gray-500 mt-1">{category.count}个频道</p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-2xl font-bold mb-4">🎧 播客FM</h3>
              <p className="text-gray-300 mb-6 max-w-md">
                汇聚全球优质播客内容，为你提供最佳的音频体验。随时随地，享受知识与娱乐。
              </p>
              <div className="flex space-x-4">
                <a href="#" className="text-gray-400 hover:text-white transition duration-200">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z"/>
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-white transition duration-200">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M22.46 6c-.77.35-1.6.58-2.46.69.88-.53 1.56-1.37 1.88-2.38-.83.5-1.75.85-2.72 1.05C18.37 4.5 17.26 4 16 4c-2.35 0-4.27 1.92-4.27 4.29 0 .34.04.67.11.98C8.28 9.09 5.11 7.38 3 4.79c-.37.63-.58 1.37-.58 2.15 0 1.49.75 2.81 1.91 3.56-.71 0-1.37-.2-1.95-.5v.03c0 2.08 1.48 3.82 3.44 4.21a4.22 4.22 0 0 1-1.93.07 4.28 4.28 0 0 0 4 2.98 8.521 8.521 0 0 1-5.33 1.84c-.34 0-.68-.02-1.02-.06C3.44 20.29 5.7 21 8.12 21 16 21 20.33 14.46 20.33 8.79c0-.19 0-.37-.01-.56.84-.6 1.56-1.36 2.14-2.23z"/>
                  </svg>
                </a>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">快速链接</h4>
              <ul className="space-y-2 text-gray-300">
                <li><Link to="/about" className="hover:text-white transition duration-200">关于我们</Link></li>
                <li><Link to="/contact" className="hover:text-white transition duration-200">联系我们</Link></li>
                <li><Link to="/help" className="hover:text-white transition duration-200">帮助中心</Link></li>
                <li><Link to="/feedback" className="hover:text-white transition duration-200">反馈建议</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">法律信息</h4>
              <ul className="space-y-2 text-gray-300">
                <li><Link to="/terms" className="hover:text-white transition duration-200">服务条款</Link></li>
                <li><Link to="/privacy" className="hover:text-white transition duration-200">隐私政策</Link></li>
                <li><Link to="/copyright" className="hover:text-white transition duration-200">版权声明</Link></li>
                <li><Link to="/disclaimer" className="hover:text-white transition duration-200">免责声明</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2025 播客FM. 保留所有权利.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;