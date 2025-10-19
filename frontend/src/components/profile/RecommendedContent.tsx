import React from 'react';

interface RecommendedItem {
  id: string;
  title: string;
  channel: string;
  duration: string;
  plays: string;
  timeAgo: string;
  image: string;
}

const RecommendedContent: React.FC = () => {
  const recommendedItems: RecommendedItem[] = [
    {
      id: '1',
      title: '诗词里的中国：唐诗宋词赏析',
      channel: '文化漫谈',
      duration: '38分钟',
      plays: '1.5万',
      timeAgo: '1周前',
      image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=60&h=60&fit=crop&crop=center',
    },
    {
      id: '2',
      title: '从零到独角兽：创业者的心路历程',
      channel: '商业洞察',
      duration: '52分钟',
      plays: '1.8万',
      timeAgo: '3天前',
      image: 'https://images.unsplash.com/photo-1556075798-4825dfaaf498?w=60&h=60&fit=crop&crop=center',
    },
    {
      id: '3',
      title: '营养师的健康饮食指南',
      channel: '健康生活',
      duration: '41分钟',
      plays: '1.3万',
      timeAgo: '5天前',
      image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=60&h=60&fit=crop&crop=center',
    },
  ];

  const handleItemClick = (item: RecommendedItem) => {
    alert(`播放节目：${item.title}（原型演示）`);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">为你推荐</h2>
        <button className="text-primary-600 hover:text-primary-700 text-sm font-medium transition duration-200">
          更多推荐
        </button>
      </div>
      
      <div className="space-y-4">
        {recommendedItems.map((item) => (
          <div 
            key={item.id}
            onClick={() => handleItemClick(item)}
            className="flex items-start space-x-3 cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition duration-200"
          >
            <img 
              src={item.image} 
              alt={item.channel} 
              className="w-12 h-12 rounded-lg flex-shrink-0"
            />
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-gray-900 text-sm mb-1">{item.title}</h3>
              <p className="text-xs text-gray-600 mb-1">{item.channel} · {item.duration}</p>
              <div className="flex items-center text-xs text-gray-500">
                <span>{item.plays} 播放</span>
                <span className="mx-1">·</span>
                <span>{item.timeAgo}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecommendedContent;