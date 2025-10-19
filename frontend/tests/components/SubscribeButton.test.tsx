import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import SubscribeButton from '../../src/components/ui/SubscribeButton';
import { useAuth } from '../../src/contexts/AuthContext';
import { toast } from 'react-hot-toast';

// Mock dependencies
jest.mock('../../src/contexts/AuthContext');
jest.mock('react-hot-toast');

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockToast = toast as jest.Mocked<typeof toast>;

// Mock fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('SubscribeButton Component Tests', () => {
  const mockChannel = {
    id: 'channel-123',
    title: 'Test Channel',
    description: 'Test Description',
    imageUrl: 'https://example.com/image.jpg',
    category: 'Technology',
  };

  const mockUser = {
    id: 'user-123',
    username: 'testuser',
    email: 'test@example.com',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockClear();
    
    // Default auth context mock
    mockUseAuth.mockReturnValue({
      user: mockUser,
      isAuthenticated: true,
      login: jest.fn(),
      logout: jest.fn(),
      register: jest.fn(),
    });

    // Mock localStorage
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: jest.fn(() => 'mock-token'),
        setItem: jest.fn(),
        removeItem: jest.fn(),
      },
      writable: true,
    });
  });

  describe('Rendering', () => {
    it('should render subscribe button when not subscribed', () => {
      render(<SubscribeButton channel={mockChannel} isSubscribed={false} />);
      
      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent('订阅');
      expect(button).not.toHaveClass('bg-gray-500');
    });

    it('should render unsubscribe button when subscribed', () => {
      render(<SubscribeButton channel={mockChannel} isSubscribed={true} />);
      
      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent('已订阅');
      expect(button).toHaveClass('bg-gray-500');
    });

    it('should show loading state when processing', () => {
      render(<SubscribeButton channel={mockChannel} isSubscribed={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(button).toBeDisabled();
      expect(button).toHaveTextContent('处理中...');
    });

    it('should render with custom className', () => {
      const customClass = 'custom-class';
      render(
        <SubscribeButton 
          channel={mockChannel} 
          isSubscribed={false} 
          className={customClass}
        />
      );
      
      const button = screen.getByRole('button');
      expect(button).toHaveClass(customClass);
    });

    it('should render with custom size', () => {
      render(
        <SubscribeButton 
          channel={mockChannel} 
          isSubscribed={false} 
          size="sm"
        />
      );
      
      const button = screen.getByRole('button');
      expect(button).toHaveClass('px-3', 'py-1', 'text-sm');
    });
  });

  describe('Authentication', () => {
    it('should redirect to login when not authenticated', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        login: jest.fn(),
        logout: jest.fn(),
        register: jest.fn(),
      });

      const mockOnAuthRequired = jest.fn();
      render(
        <SubscribeButton 
          channel={mockChannel} 
          isSubscribed={false}
          onAuthRequired={mockOnAuthRequired}
        />
      );
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(mockOnAuthRequired).toHaveBeenCalled();
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should show login prompt when not authenticated and no callback provided', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        login: jest.fn(),
        logout: jest.fn(),
        register: jest.fn(),
      });

      render(<SubscribeButton channel={mockChannel} isSubscribed={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(mockToast.error).toHaveBeenCalledWith('请先登录');
    });
  });

  describe('Subscribe Functionality', () => {
    it('should subscribe successfully', async () => {
      const mockOnSubscriptionChange = jest.fn();
      
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'sub-123',
            userId: 'user-123',
            channelId: 'channel-123',
          },
        }),
      });

      render(
        <SubscribeButton 
          channel={mockChannel} 
          isSubscribed={false}
          onSubscriptionChange={mockOnSubscriptionChange}
        />
      );
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3001/api/subscriptions',
          expect.objectContaining({
            method: 'POST',
            headers: expect.objectContaining({
              'Content-Type': 'application/json',
              'Authorization': 'Bearer mock-token',
            }),
            body: JSON.stringify({ channelId: 'channel-123' }),
          })
        );
      });

      await waitFor(() => {
        expect(mockOnSubscriptionChange).toHaveBeenCalledWith(true);
        expect(mockToast.success).toHaveBeenCalledWith('订阅成功');
      });
    });

    it('should handle subscribe error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          success: false,
          error: 'Channel not found',
        }),
      });

      render(<SubscribeButton channel={mockChannel} isSubscribed={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith('订阅失败: Channel not found');
      });
    });

    it('should handle network error during subscribe', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      render(<SubscribeButton channel={mockChannel} isSubscribed={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith('订阅失败，请重试');
      });
    });
  });

  describe('Unsubscribe Functionality', () => {
    it('should unsubscribe successfully', async () => {
      const mockOnSubscriptionChange = jest.fn();
      
      // Mock the initial fetch to get subscription ID
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              subscriptions: [{
                id: 'sub-123',
                channelId: 'channel-123',
              }],
            },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            message: 'Successfully unsubscribed',
          }),
        });

      render(
        <SubscribeButton 
          channel={mockChannel} 
          isSubscribed={true}
          onSubscriptionChange={mockOnSubscriptionChange}
        />
      );
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3001/api/subscriptions',
          expect.objectContaining({
            method: 'GET',
            headers: expect.objectContaining({
              'Authorization': 'Bearer mock-token',
            }),
          })
        );
      });

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3001/api/subscriptions/sub-123',
          expect.objectContaining({
            method: 'DELETE',
            headers: expect.objectContaining({
              'Authorization': 'Bearer mock-token',
            }),
          })
        );
      });

      await waitFor(() => {
        expect(mockOnSubscriptionChange).toHaveBeenCalledWith(false);
        expect(mockToast.success).toHaveBeenCalledWith('取消订阅成功');
      });
    });

    it('should handle unsubscribe error', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              subscriptions: [{
                id: 'sub-123',
                channelId: 'channel-123',
              }],
            },
          }),
        })
        .mockResolvedValueOnce({
          ok: false,
          json: async () => ({
            success: false,
            error: 'Subscription not found',
          }),
        });

      render(<SubscribeButton channel={mockChannel} isSubscribed={true} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith('取消订阅失败: Subscription not found');
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      render(<SubscribeButton channel={mockChannel} isSubscribed={false} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', expect.stringContaining('订阅'));
    });

    it('should be keyboard accessible', () => {
      render(<SubscribeButton channel={mockChannel} isSubscribed={false} />);
      
      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();
      
      fireEvent.keyDown(button, { key: 'Enter' });
      expect(button).toBeDisabled(); // Should start processing
    });

    it('should have proper disabled state', () => {
      render(<SubscribeButton channel={mockChannel} isSubscribed={false} disabled />);
      
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('Edge Cases', () => {
    it('should handle missing channel ID', () => {
      const channelWithoutId = { ...mockChannel, id: '' };
      
      render(<SubscribeButton channel={channelWithoutId} isSubscribed={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(mockToast.error).toHaveBeenCalledWith('频道信息无效');
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should handle rapid clicks', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: {} }),
      });

      render(<SubscribeButton channel={mockChannel} isSubscribed={false} />);
      
      const button = screen.getByRole('button');
      
      // Rapid clicks
      fireEvent.click(button);
      fireEvent.click(button);
      fireEvent.click(button);
      
      // Should only make one API call
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledTimes(1);
      });
    });

    it('should handle component unmount during API call', async () => {
      mockFetch.mockImplementation(() => 
        new Promise(resolve => setTimeout(resolve, 1000))
      );

      const { unmount } = render(
        <SubscribeButton channel={mockChannel} isSubscribed={false} />
      );
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      // Unmount component before API call completes
      unmount();
      
      // Should not cause any errors or memory leaks
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalled();
      });
    });
  });
});