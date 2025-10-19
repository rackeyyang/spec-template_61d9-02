import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { profileService, ProfileStats, ActivityItem } from '../services/profileService';
import { useListenHistory } from '../hooks/useListenHistory';
import { UserProfile } from '../types/user';
import UserStats from '../components/profile/UserStats';
import ActivityTimeline from '../components/profile/ActivityTimeline';
import ProfileSidebar from '../components/profile/ProfileSidebar';
import RecommendedContent from '../components/profile/RecommendedContent';
import ListeningStats from '../components/profile/ListeningStats';
import SubscriptionList from '../components/subscription/SubscriptionList';
import FavoritesList from '../components/subscription/FavoritesList';

const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const { stats: listenStats } = useListenHistory();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileStats, setProfileStats] = useState<ProfileStats | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const fetchProfileData = async () => {
      if (!user) return;

      try {
        setLoading(true);
        setError(null);

        const [profileData, statsData, activityData] = await Promise.all([
          profileService.getUserProfile(),
          profileService.getStats(),
          profileService.getActivity(1, 4) // Get first 4 activities for overview
        ]);

        setProfile(profileData);
        setProfileStats(statsData);
        setActivities(activityData.activities);
      } catch (err: any) {
        setError(err.message || '加载个人资料失败');
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">请先登录</h2>
          <p className="text-gray-600">您需要登录才能查看个人中心</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">加载失败</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition duration-200"
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 text-gray-900">
      {/* 导航栏 */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-2xl font-bold text-primary-600">🎧 播客FM</h1>
              </div>
            </div>
            
            {/* 导航菜单 */}
            <div className="hidden md:block">
              <div className="ml-10 flex items-baseline space-x-8">
                <a href="/" className="text-gray-600 hover:text-primary-600 transition duration-200">首页</a>
                <a href="/channels" className="text-gray-600 hover:text-primary-600 transition duration-200">频道</a>
                <a href="#" className="text-gray-600 hover:text-primary-600 transition duration-200">分类</a>
                <a href="#" className="text-gray-600 hover:text-primary-600 transition duration-200">排行榜</a>
              </div>
            </div>
            
            {/* 用户操作 */}
            <div className="flex items-center space-x-4">
              {/* 搜索框 */}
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
              
              {/* 用户菜单 */}
              <div className="flex items-center space-x-3">
                <button className="p-2 text-gray-600 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition duration-200">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-5 5v-5zM4 19h6v-6H4v6zM4 5h6V3H4v2zM14 5h6V3h-6v2z"></path>
                  </svg>
                </button>
                <div className="relative">
                  <button className="flex items-center space-x-2 p-2 text-gray-600 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition duration-200">
                    <img 
                      src={profile?.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=32&h=32&fit=crop&crop=face"} 
                      alt="用户头像" 
                      className="w-8 h-8 rounded-full"
                    />
                    <span className="hidden md:block text-sm font-medium text-primary-600">{profile?.username || user.username}</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* 主要内容 */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* 侧边栏 */}
          <div className="lg:col-span-1">
            <ProfileSidebar
              profile={profile}
              profileStats={profileStats}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />
          </div>
          
          {/* 主内容区 */}
          <div className="lg:col-span-3">
            {activeTab === 'overview' && (
              <>
                {/* 概览卡片 */}
                <UserStats 
                  profileStats={profileStats}
                  listenStats={listenStats}
                />
                
                {/* 最近活动 */}
                <ActivityTimeline activities={activities} />
                
                {/* 推荐内容 */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <RecommendedContent />
                  <ListeningStats listenStats={listenStats} />
                </div>
              </>
            )}
            
            {activeTab === 'subscriptions' && (
              <SubscriptionList showManageButton={false} />
            )}
            
            {activeTab === 'favorites' && (
              <FavoritesList showManageButton={false} />
            )}
            
            {activeTab === 'history' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">收听历史</h2>
                <p className="text-gray-600">收听历史功能开发中...</p>
              </div>
            )}
            
            {activeTab === 'settings' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">账户设置</h2>
                <p className="text-gray-600">账户设置功能开发中...</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProfilePage;