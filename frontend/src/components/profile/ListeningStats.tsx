import React, { useState } from 'react';
import { ListenHistoryStats } from '../../hooks/useListenHistory';

interface ListeningStatsProps {
  listenStats: ListenHistoryStats | null;
}

const ListeningStats: React.FC<ListeningStatsProps> = ({ listenStats }) => {
  const [selectedPeriod, setSelectedPeriod] = useState('本周');

  const handlePeriodChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const period = event.target.value;
    setSelectedPeriod(period);
    alert(`切换到${period}统计（原型演示）`);
  };

  const formatTime = (minutes: number): string => {
    if (minutes < 60) return `${minutes}分钟`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}.${Math.round(mins/6)}h` : `${hours}h`;
  };

  // Calculate weekly stats from listen stats or use mock data
  const weeklyListenTime = listenStats ? 
    Math.round(listenStats.totalListenTime / 4) : // Assume total is monthly, divide by 4 for weekly
    15.2 * 60; // 15.2 hours in minutes

  const weeklyCompletedEpisodes = listenStats ?
    Math.round(listenStats.completedEpisodes / 4) :
    42;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">收听统计</h2>
        <select 
          value={selectedPeriod}
          onChange={handlePeriodChange}
          className="text-sm border border-gray-300 rounded-lg px-3 py-1 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        >
          <option>本周</option>
          <option>本月</option>
          <option>本年</option>
        </select>
      </div>
      
      {/* 统计图表区域 */}
      <div className="h-48 bg-gray-50 rounded-lg flex items-center justify-center mb-4">
        <div className="text-center">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
          </svg>
          <p className="text-gray-500 text-sm">收听时长统计图表</p>
          <p className="text-gray-400 text-xs">（原型演示）</p>
        </div>
      </div>
      
      {/* 统计数据 */}
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center">
          <div className="text-lg font-semibold text-gray-900">
            {formatTime(weeklyListenTime)}
          </div>
          <div className="text-xs text-gray-500">本周收听</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-semibold text-gray-900">
            {weeklyCompletedEpisodes}
          </div>
          <div className="text-xs text-gray-500">完成节目</div>
        </div>
      </div>
    </div>
  );
};

export default ListeningStats;