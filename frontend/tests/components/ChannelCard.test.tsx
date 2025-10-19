import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import ChannelCard from '../../src/components/channels/ChannelCard';
import { AuthProvider } from '../../src/contexts/AuthContext';

// Mock the channel service
jest.mock('../../src/services/channelService', () => ({
  subscribeToChannel: jest.fn(),
  unsubscribeFromChannel: jest.fn(),
}));

const mockChannelService = require('../../src/services/channelService');

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          {children}
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

const mockChannel = {
  id: 'channel-1',
  title: 'Tech Talk Podcast',
  description: 'A podcast about technology and innovation in the modern world',
  coverImageUrl: 'https://example.com/cover.jpg',
  category: 'technology',
  authorName: 'John Doe',
  subscriberCount: 1500,
  episodeCount: 42,
  createdAt: '2023-01-01T00:00:00Z',
  updatedAt: '2023-12-01T00:00:00Z',
};

describe('ChannelCard Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render channel information correctly', () => {
    render(
      <TestWrapper>
        <ChannelCard channel={mockChannel} />
      </TestWrapper>
    );

    expect(screen.getByText('Tech Talk Podcast')).toBeInTheDocument();
    expect(screen.getByText(/A podcast about technology and innovation/)).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('1,500 订阅者')).toBeInTheDocument();
    expect(screen.getByText('42 集')).toBeInTheDocument();
  });

  it('should display cover image with alt text', () => {
    render(
      <TestWrapper>
        <ChannelCard channel={mockChannel} />
      </TestWrapper>
    );

    const coverImage = screen.getByAltText('Tech Talk Podcast');
    expect(coverImage).toBeInTheDocument();
    expect(coverImage).toHaveAttribute('src', 'https://example.com/cover.jpg');
  });

  it('should show fallback image when cover image fails to load', async () => {
    render(
      <TestWrapper>
        <ChannelCard channel={mockChannel} />
      </TestWrapper>
    );

    const coverImage = screen.getByAltText('Tech Talk Podcast');
    
    // Simulate image load error
    fireEvent.error(coverImage);

    await waitFor(() => {
      expect(coverImage).toHaveAttribute('src', expect.stringContaining('placeholder'));
    });
  });

  it('should display category badge', () => {
    render(
      <TestWrapper>
        <ChannelCard channel={mockChannel} />
      </TestWrapper>
    );

    expect(screen.getByText('科技')).toBeInTheDocument(); // Assuming category is translated
  });

  it('should navigate to channel detail page when clicked', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <ChannelCard channel={mockChannel} />
      </TestWrapper>
    );

    const channelLink = screen.getByRole('link');
    expect(channelLink).toHaveAttribute('href', '/channels/channel-1');
  });

  it('should show subscribe button for unauthenticated users', () => {
    render(
      <TestWrapper>
        <ChannelCard channel={mockChannel} showSubscribeButton />
      </TestWrapper>
    );

    expect(screen.getByText('订阅')).toBeInTheDocument();
  });

  it('should show unsubscribe button when user is subscribed', () => {
    render(
      <TestWrapper>
        <ChannelCard 
          channel={mockChannel} 
          showSubscribeButton 
          isSubscribed={true}
        />
      </TestWrapper>
    );

    expect(screen.getByText('已订阅')).toBeInTheDocument();
  });

  it('should handle subscribe action', async () => {
    const user = userEvent.setup();
    mockChannelService.subscribeToChannel.mockResolvedValue({
      subscription: { id: 'sub-1' },
    });

    render(
      <TestWrapper>
        <ChannelCard 
          channel={mockChannel} 
          showSubscribeButton 
          isSubscribed={false}
          onSubscriptionChange={jest.fn()}
        />
      </TestWrapper>
    );

    const subscribeButton = screen.getByText('订阅');
    await user.click(subscribeButton);

    await waitFor(() => {
      expect(mockChannelService.subscribeToChannel).toHaveBeenCalledWith('channel-1');
    });
  });

  it('should handle unsubscribe action', async () => {
    const user = userEvent.setup();
    const onSubscriptionChange = jest.fn();
    mockChannelService.unsubscribeFromChannel.mockResolvedValue({});

    render(
      <TestWrapper>
        <ChannelCard 
          channel={mockChannel} 
          showSubscribeButton 
          isSubscribed={true}
          onSubscriptionChange={onSubscriptionChange}
        />
      </TestWrapper>
    );

    const unsubscribeButton = screen.getByText('已订阅');
    await user.click(unsubscribeButton);

    await waitFor(() => {
      expect(mockChannelService.unsubscribeFromChannel).toHaveBeenCalledWith('channel-1');
      expect(onSubscriptionChange).toHaveBeenCalledWith('channel-1', false);
    });
  });

  it('should show loading state during subscription action', async () => {
    const user = userEvent.setup();
    
    // Mock a delayed response
    mockChannelService.subscribeToChannel.mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve({ subscription: { id: 'sub-1' } }), 100))
    );

    render(
      <TestWrapper>
        <ChannelCard 
          channel={mockChannel} 
          showSubscribeButton 
          isSubscribed={false}
        />
      </TestWrapper>
    );

    const subscribeButton = screen.getByText('订阅');
    await user.click(subscribeButton);

    expect(screen.getByText('订阅中...')).toBeInTheDocument();
    expect(subscribeButton).toBeDisabled();

    await waitFor(() => {
      expect(screen.queryByText('订阅中...')).not.toBeInTheDocument();
    });
  });

  it('should handle subscription errors gracefully', async () => {
    const user = userEvent.setup();
    mockChannelService.subscribeToChannel.mockRejectedValue(new Error('Subscription failed'));

    render(
      <TestWrapper>
        <ChannelCard 
          channel={mockChannel} 
          showSubscribeButton 
          isSubscribed={false}
        />
      </TestWrapper>
    );

    const subscribeButton = screen.getByText('订阅');
    await user.click(subscribeButton);

    await waitFor(() => {
      expect(screen.getByText('订阅失败')).toBeInTheDocument();
    });
  });

  it('should format large subscriber counts correctly', () => {
    const channelWithManySubscribers = {
      ...mockChannel,
      subscriberCount: 1234567,
    };

    render(
      <TestWrapper>
        <ChannelCard channel={channelWithManySubscribers} />
      </TestWrapper>
    );

    expect(screen.getByText('123.5万 订阅者')).toBeInTheDocument();
  });

  it('should truncate long descriptions', () => {
    const channelWithLongDescription = {
      ...mockChannel,
      description: 'A'.repeat(200), // Very long description
    };

    render(
      <TestWrapper>
        <ChannelCard channel={channelWithLongDescription} />
      </TestWrapper>
    );

    const description = screen.getByText(/A{1,}/);
    expect(description.textContent?.length).toBeLessThan(200);
    expect(description.textContent).toContain('...');
  });

  it('should show hover effects on card', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <ChannelCard channel={mockChannel} />
      </TestWrapper>
    );

    const card = screen.getByRole('link');
    
    await user.hover(card);
    
    expect(card).toHaveClass('hover:shadow-md');
    expect(card).toHaveClass('hover:-translate-y-1');
  });

  it('should display creation date when showDate is true', () => {
    render(
      <TestWrapper>
        <ChannelCard channel={mockChannel} showDate />
      </TestWrapper>
    );

    expect(screen.getByText(/2023年1月/)).toBeInTheDocument();
  });

  it('should have proper accessibility attributes', () => {
    render(
      <TestWrapper>
        <ChannelCard channel={mockChannel} showSubscribeButton />
      </TestWrapper>
    );

    const channelLink = screen.getByRole('link');
    const subscribeButton = screen.getByRole('button', { name: /订阅/ });
    const coverImage = screen.getByRole('img');

    expect(channelLink).toHaveAttribute('aria-label', expect.stringContaining('Tech Talk Podcast'));
    expect(subscribeButton).toHaveAttribute('aria-label', expect.stringContaining('订阅'));
    expect(coverImage).toHaveAttribute('alt', 'Tech Talk Podcast');
  });

  it('should support compact layout mode', () => {
    render(
      <TestWrapper>
        <ChannelCard channel={mockChannel} compact />
      </TestWrapper>
    );

    const card = screen.getByRole('link');
    expect(card).toHaveClass('flex-row'); // Horizontal layout for compact mode
  });

  it('should show new badge for recently created channels', () => {
    const recentChannel = {
      ...mockChannel,
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago
    };

    render(
      <TestWrapper>
        <ChannelCard channel={recentChannel} />
      </TestWrapper>
    );

    expect(screen.getByText('新')).toBeInTheDocument();
  });
});