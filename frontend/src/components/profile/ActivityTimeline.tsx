import React from 'react';
import { ActivityItem } from '../../services/profileService';

interface ActivityTimelineProps {
  activities: ActivityItem[];
}

const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ activities }) => {
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'listen':
      case 'complete':
        return (
          <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-primary-600" fill="currentColor" viewBox="0 0 20 20">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>
        );
      case 'subscribe':
        return (
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
            </svg>
          </div>
        );
      case 'favorite':
        return (
          <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd"></path>
            </svg>
          </div>
        );
      default:
        return (
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"></path>
            </svg>
          </div>
        );
    }
  };

  const getActivityText = (activity: ActivityItem) => {
    switch (activity.type) {
      case 'complete':
        return `完成收听《${activity.episodeTitle}》`;
      case 'listen':
        return `正在收听《${activity.episodeTitle}》`;
      case 'subscribe':
        return `订阅了新频道《${activity.channelName}》`;
      case 'favorite':
        return `收藏了节目《${activity.episodeTitle}》`;
      default:
        return `分享了节目《${activity.episodeTitle}》`;
    }
  };

  const getActivitySubtext = (activity: ActivityItem) => {
    if (activity.channelName && activity.type !== 'subscribe') {
      return `来自频道：${activity.channelName}`;
    }
    if (activity.type === 'subscribe') {
      return '深度解析商业案例，分享创业经验';
    }
    return '';
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const activityTime = new Date(timestamp);
    const diffInHours = Math.floor((now.getTime() - activityTime.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return '刚刚';
    if (diffInHours < 24) return `${diffInHours}小时前`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}天前`;
  };

  // Mock data if no activities provided
  const mockActivities: ActivityItem[] = [
    {
      id: '1',
      type: 'complete',
      episodeId: 'ep1',
      channelId: 'ch1',
      episodeTitle: 'AI革命：改变世界的技术',
      channelName: '科技前沿',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    },
    {
      id: '2',
      type: 'subscribe',
      channelId: 'ch2',
      channelName: '商业洞察',
      timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), // 5 hours ago
    },
    {
      id: '3',
      type: 'favorite',
      episodeId: 'ep3',
      channelId: 'ch1',
      episodeTitle: '区块链技术的未来展望',
      channelName: '科技前沿',
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
    },
    {
      id: '4',
      type: 'listen',
      episodeId: 'ep4',
      channelId: 'ch3',
      episodeTitle: '营养师的健康饮食指南',
      channelName: '健康生活',
      timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
    },
  ];

  const displayActivities = activities.length > 0 ? activities : mockActivities;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">最近活动</h2>
        <button className="text-primary-600 hover:text-primary-700 text-sm font-medium transition duration-200">
          查看全部
        </button>
      </div>
      
      <div className="space-y-4">
        {displayActivities.map((activity) => (
          <div key={activity.id} className="flex items-start space-x-4 p-4 hover:bg-gray-50 rounded-lg transition duration-200">
            {getActivityIcon(activity.type)}
            <div className="flex-1">
              <p className="text-gray-900 font-medium">{getActivityText(activity)}</p>
              {getActivitySubtext(activity) && (
                <p className="text-gray-600 text-sm">{getActivitySubtext(activity)}</p>
              )}
              <p className="text-gray-500 text-xs mt-1">{formatTimeAgo(activity.timestamp)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ActivityTimeline;