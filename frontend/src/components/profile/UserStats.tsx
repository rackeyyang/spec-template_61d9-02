import React from 'react';
import { ProfileStats } from '../../services/profileService';
import { ListenHistoryStats } from '../../hooks/useListenHistory';

interface UserStatsProps {
  profileStats: ProfileStats | null;
  listenStats: ListenHistoryStats | null;
}

const UserStats: React.FC<UserStatsProps> = ({ profileStats, listenStats }) => {
  // Calculate today's listening time from listen stats
  const todayListenTime = listenStats ? 
    Math.round(listenStats.totalListenTime / 60) : 0; // Convert to hours
  
  // Calculate percentage change (mock data for prototype)
  const yesterdayTime = Math.max(1, todayListenTime - 0.5);
  const changePercent = Math.round(((todayListenTime - yesterdayTime) / yesterdayTime) * 100);
  
  // Format time display
  const formatTime = (minutes: number): string => {
    if (minutes < 60) return `${minutes}分钟`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}.${Math.round(mins/6)}小时` : `${hours}小时`;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      {/* 今日收听 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">今日收听</h3>
          <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h8m-9 5a9 9 0 1118 0H3z"></path>
            </svg>
          </div>
        </div>
        <div className="text-3xl font-bold text-gray-900 mb-2">
          {formatTime(todayListenTime)}
        </div>
        <div className="flex items-center text-sm text-green-600">
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 11l5-5m0 0l5 5m-5-5v12"></path>
          </svg>
          <span>比昨天多 {changePercent}%</span>
        </div>
      </div>
      
      {/* 本周新增 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">本周新增</h3>
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
            </svg>
          </div>
        </div>
        <div className="text-3xl font-bold text-gray-900 mb-2">
          {profileStats?.subscriptions || 12}个
        </div>
        <div className="text-sm text-gray-600">新订阅频道</div>
      </div>
      
      {/* 完成进度 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">完成进度</h3>
          <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"></path>
            </svg>
          </div>
        </div>
        <div className="text-3xl font-bold text-gray-900 mb-2">
          {listenStats ? Math.round(listenStats.completionRate) : 85}%
        </div>
        <div className="text-sm text-gray-600">节目完成率</div>
      </div>
    </div>
  );
};

export default UserStats;