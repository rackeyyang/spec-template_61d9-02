import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ActivityTimeline from '../../src/components/profile/ActivityTimeline';

const mockActivities = [
  {
    id: 'activity-1',
    type: 'subscription' as const,
    title: '订阅了频道',
    description: '科技前沿',
    timestamp: '2024-01-15T10:30:00Z',
    metadata: {
      channelId: 'channel-1',
      channelName: '科技前沿',
      channelImage: 'https://example.com/tech.jpg',
    },
  },
  {
    id: 'activity-2',
    type: 'favorite' as const,
    title: '收藏了节目',
    description: 'AI革命：改变世界的技术',
    timestamp: '2024-01-14T15:20:00Z',
    metadata: {
      episodeId: 'episode-1',
      episodeTitle: 'AI革命：改变世界的技术',
      channelName: '科技前沿',
      episodeImage: 'https://example.com/episode.jpg',
    },
  },
  {
    id: 'activity-3',
    type: 'listen' as const,
    title: '收听了节目',
    description: '区块链技术的未来展望',
    timestamp: '2024-01-13T09:15:00Z',
    metadata: {
      episodeId: 'episode-2',
      episodeTitle: '区块链技术的未来展望',
      channelName: '科技前沿',
      progress: 85,
      duration: 2400,
    },
  },
  {
    id: 'activity-4',
    type: 'complete' as const,
    title: '完成了节目',
    description: '云计算的发展趋势与挑战',
    timestamp: '2024-01-12T14:45:00Z',
    metadata: {
      episodeId: 'episode-3',
      episodeTitle: '云计算的发展趋势与挑战',
      channelName: '科技前沿',
      duration: 2520,
    },
  },
];

const renderWithRouter = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('ActivityTimeline Component', () => {
  describe('Rendering', () => {
    it('should render activity timeline with activities', () => {
      renderWithRouter(<ActivityTimeline activities={mockActivities} />);

      expect(screen.getByText('订阅了频道')).toBeInTheDocument();
      expect(screen.getByText('收藏了节目')).toBeInTheDocument();
      expect(screen.getByText('收听了节目')).toBeInTheDocument();
      expect(screen.getByText('完成了节目')).toBeInTheDocument();
    });

    it('should display activity descriptions', () => {
      renderWithRouter(<ActivityTimeline activities={mockActivities} />);

      expect(screen.getByText('科技前沿')).toBeInTheDocument();
      expect(screen.getByText('AI革命：改变世界的技术')).toBeInTheDocument();
      expect(screen.getByText('区块链技术的未来展望')).toBeInTheDocument();
      expect(screen.getByText('云计算的发展趋势与挑战')).toBeInTheDocument();
    });

    it('should format timestamps correctly', () => {
      renderWithRouter(<ActivityTimeline activities={mockActivities} />);

      expect(screen.getByText('1天前')).toBeInTheDocument(); // Assuming current date is around 2024-01-16
      expect(screen.getByText('2天前')).toBeInTheDocument();
      expect(screen.getByText('3天前')).toBeInTheDocument();
      expect(screen.getByText('4天前')).toBeInTheDocument();
    });

    it('should show empty state when no activities', () => {
      renderWithRouter(<ActivityTimeline activities={[]} />);

      expect(screen.getByText('暂无活动记录')).toBeInTheDocument();
      expect(screen.getByText('开始探索播客内容，这里将显示你的活动历史')).toBeInTheDocument();
    });
  });

  describe('Activity Types', () => {
    it('should display subscription activity with correct icon', () => {
      const subscriptionActivity = [mockActivities[0]];
      renderWithRouter(<ActivityTimeline activities={subscriptionActivity} />);

      const subscriptionIcon = screen.getByTestId('subscription-icon');
      expect(subscriptionIcon).toBeInTheDocument();
      expect(subscriptionIcon).toHaveClass('text-blue-600');
    });

    it('should display favorite activity with correct icon', () => {
      const favoriteActivity = [mockActivities[1]];
      renderWithRouter(<ActivityTimeline activities={favoriteActivity} />);

      const favoriteIcon = screen.getByTestId('favorite-icon');
      expect(favoriteIcon).toBeInTheDocument();
      expect(favoriteIcon).toHaveClass('text-red-500');
    });

    it('should display listen activity with correct icon and progress', () => {
      const listenActivity = [mockActivities[2]];
      renderWithRouter(<ActivityTimeline activities={listenActivity} />);

      const listenIcon = screen.getByTestId('listen-icon');
      expect(listenIcon).toBeInTheDocument();
      expect(listenIcon).toHaveClass('text-green-600');

      expect(screen.getByText('85%')).toBeInTheDocument();
    });

    it('should display complete activity with correct icon', () => {
      const completeActivity = [mockActivities[3]];
      renderWithRouter(<ActivityTimeline activities={completeActivity} />);

      const completeIcon = screen.getByTestId('complete-icon');
      expect(completeIcon).toBeInTheDocument();
      expect(completeIcon).toHaveClass('text-purple-600');
    });
  });

  describe('Activity Metadata', () => {
    it('should display channel information for subscription activities', () => {
      const subscriptionActivity = [mockActivities[0]];
      renderWithRouter(<ActivityTimeline activities={subscriptionActivity} />);

      expect(screen.getByText('科技前沿')).toBeInTheDocument();
      expect(screen.getByAltText('科技前沿')).toBeInTheDocument();
    });

    it('should display episode information for favorite activities', () => {
      const favoriteActivity = [mockActivities[1]];
      renderWithRouter(<ActivityTimeline activities={favoriteActivity} />);

      expect(screen.getByText('AI革命：改变世界的技术')).toBeInTheDocument();
      expect(screen.getByText('来自 科技前沿')).toBeInTheDocument();
    });

    it('should display progress information for listen activities', () => {
      const listenActivity = [mockActivities[2]];
      renderWithRouter(<ActivityTimeline activities={listenActivity} />);

      expect(screen.getByText('区块链技术的未来展望')).toBeInTheDocument();
      expect(screen.getByText('来自 科技前沿')).toBeInTheDocument();
      expect(screen.getByText('85%')).toBeInTheDocument();

      // Check progress bar
      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow', '85');
    });

    it('should display duration information for complete activities', () => {
      const completeActivity = [mockActivities[3]];
      renderWithRouter(<ActivityTimeline activities={completeActivity} />);

      expect(screen.getByText('云计算的发展趋势与挑战')).toBeInTheDocument();
      expect(screen.getByText('来自 科技前沿')).toBeInTheDocument();
      expect(screen.getByText('42分钟')).toBeInTheDocument(); // 2520 seconds = 42 minutes
    });
  });

  describe('Interactions', () => {
    it('should handle activity item clicks', () => {
      const onActivityClick = jest.fn();
      renderWithRouter(
        <ActivityTimeline activities={mockActivities} onActivityClick={onActivityClick} />
      );

      const firstActivity = screen.getByText('订阅了频道').closest('div');
      fireEvent.click(firstActivity!);

      expect(onActivityClick).toHaveBeenCalledWith(mockActivities[0]);
    });

    it('should navigate to channel page when subscription activity is clicked', () => {
      renderWithRouter(<ActivityTimeline activities={[mockActivities[0]]} />);

      const subscriptionActivity = screen.getByText('科技前沿').closest('a');
      expect(subscriptionActivity).toHaveAttribute('href', '/channels/channel-1');
    });

    it('should navigate to episode page when episode activity is clicked', () => {
      renderWithRouter(<ActivityTimeline activities={[mockActivities[1]]} />);

      const episodeActivity = screen.getByText('AI革命：改变世界的技术').closest('a');
      expect(episodeActivity).toHaveAttribute('href', '/episodes/episode-1');
    });
  });

  describe('Filtering and Sorting', () => {
    it('should support filtering by activity type', () => {
      renderWithRouter(
        <ActivityTimeline 
          activities={mockActivities} 
          filterType="subscription"
        />
      );

      expect(screen.getByText('订阅了频道')).toBeInTheDocument();
      expect(screen.queryByText('收藏了节目')).not.toBeInTheDocument();
      expect(screen.queryByText('收听了节目')).not.toBeInTheDocument();
      expect(screen.queryByText('完成了节目')).not.toBeInTheDocument();
    });

    it('should support limiting number of activities shown', () => {
      renderWithRouter(
        <ActivityTimeline 
          activities={mockActivities} 
          limit={2}
        />
      );

      expect(screen.getByText('订阅了频道')).toBeInTheDocument();
      expect(screen.getByText('收藏了节目')).toBeInTheDocument();
      expect(screen.queryByText('收听了节目')).not.toBeInTheDocument();
      expect(screen.queryByText('完成了节目')).not.toBeInTheDocument();
    });

    it('should show "show more" button when activities exceed limit', () => {
      renderWithRouter(
        <ActivityTimeline 
          activities={mockActivities} 
          limit={2}
          showMore={true}
        />
      );

      expect(screen.getByText('查看更多')).toBeInTheDocument();
    });
  });

  describe('Time Formatting', () => {
    it('should format recent timestamps correctly', () => {
      const recentActivities = [
        {
          ...mockActivities[0],
          timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutes ago
        },
        {
          ...mockActivities[1],
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        },
      ];

      renderWithRouter(<ActivityTimeline activities={recentActivities} />);

      expect(screen.getByText('5分钟前')).toBeInTheDocument();
      expect(screen.getByText('2小时前')).toBeInTheDocument();
    });

    it('should format older timestamps correctly', () => {
      const olderActivities = [
        {
          ...mockActivities[0],
          timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week ago
        },
        {
          ...mockActivities[1],
          timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // 1 month ago
        },
      ];

      renderWithRouter(<ActivityTimeline activities={olderActivities} />);

      expect(screen.getByText('1周前')).toBeInTheDocument();
      expect(screen.getByText('1个月前')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      renderWithRouter(<ActivityTimeline activities={mockActivities} />);

      expect(screen.getByRole('list')).toBeInTheDocument();
      expect(screen.getAllByRole('listitem')).toHaveLength(4);
    });

    it('should have accessible progress bars', () => {
      const listenActivity = [mockActivities[2]];
      renderWithRouter(<ActivityTimeline activities={listenActivity} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-label', '收听进度');
      expect(progressBar).toHaveAttribute('aria-valuenow', '85');
      expect(progressBar).toHaveAttribute('aria-valuemin', '0');
      expect(progressBar).toHaveAttribute('aria-valuemax', '100');
    });

    it('should support keyboard navigation', () => {
      renderWithRouter(<ActivityTimeline activities={mockActivities} />);

      const firstActivity = screen.getByText('订阅了频道').closest('div');
      expect(firstActivity).toHaveAttribute('tabIndex', '0');
    });
  });

  describe('Loading and Error States', () => {
    it('should show loading state', () => {
      renderWithRouter(<ActivityTimeline activities={[]} loading={true} />);

      expect(screen.getByText('加载活动记录中...')).toBeInTheDocument();
    });

    it('should show error state', () => {
      renderWithRouter(
        <ActivityTimeline 
          activities={[]} 
          error="Failed to load activities"
        />
      );

      expect(screen.getByText('加载活动记录失败')).toBeInTheDocument();
      expect(screen.getByText('重试')).toBeInTheDocument();
    });

    it('should handle retry action', () => {
      const onRetry = jest.fn();
      renderWithRouter(
        <ActivityTimeline 
          activities={[]} 
          error="Failed to load activities"
          onRetry={onRetry}
        />
      );

      fireEvent.click(screen.getByText('重试'));
      expect(onRetry).toHaveBeenCalled();
    });
  });

  describe('Responsive Design', () => {
    it('should adapt layout for mobile screens', () => {
      // Mock window.innerWidth
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375, // Mobile width
      });

      renderWithRouter(<ActivityTimeline activities={mockActivities} />);

      const timeline = screen.getByRole('list');
      expect(timeline).toHaveClass('space-y-4'); // Mobile spacing
    });

    it('should show compact view on small screens', () => {
      renderWithRouter(
        <ActivityTimeline 
          activities={mockActivities} 
          compact={true}
        />
      );

      // In compact mode, some details should be hidden
      expect(screen.queryByText('来自 科技前沿')).not.toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    it('should handle large number of activities efficiently', () => {
      const manyActivities = Array.from({ length: 100 }, (_, i) => ({
        ...mockActivities[0],
        id: `activity-${i}`,
        timestamp: new Date(Date.now() - i * 60 * 60 * 1000).toISOString(),
      }));

      const startTime = performance.now();
      renderWithRouter(<ActivityTimeline activities={manyActivities} />);
      const endTime = performance.now();

      // Should render within reasonable time (less than 100ms)
      expect(endTime - startTime).toBeLessThan(100);
    });

    it('should virtualize long lists when enabled', () => {
      const manyActivities = Array.from({ length: 1000 }, (_, i) => ({
        ...mockActivities[0],
        id: `activity-${i}`,
      }));

      renderWithRouter(
        <ActivityTimeline 
          activities={manyActivities} 
          virtualized={true}
          height={400}
        />
      );

      // Should only render visible items
      const renderedItems = screen.getAllByRole('listitem');
      expect(renderedItems.length).toBeLessThan(50); // Much less than 1000
    });
  });
});