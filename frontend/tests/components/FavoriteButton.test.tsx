import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import FavoriteButton from '../../src/components/ui/FavoriteButton';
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

describe('FavoriteButton Component Tests', () => {
  const mockEpisode = {
    id: 'episode-123',
    title: 'Test Episode',
    description: 'Test Description',
    audioUrl: 'https://example.com/audio.mp3',
    duration: 3600,
    channelId: 'channel-123',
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
    it('should render favorite button when not favorited', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveAttribute('aria-label', expect.stringContaining('收藏'));
      
      const icon = button.querySelector('svg');
      expect(icon).toHaveClass('text-gray-400');
    });

    it('should render unfavorite button when favorited', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={true} />);
      
      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveAttribute('aria-label', expect.stringContaining('取消收藏'));
      
      const icon = button.querySelector('svg');
      expect(icon).toHaveClass('text-red-500');
    });

    it('should show loading state when processing', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(button).toBeDisabled();
      
      const icon = button.querySelector('svg');
      expect(icon).toHaveClass('animate-pulse');
    });

    it('should render with custom size', () => {
      render(
        <FavoriteButton 
          episode={mockEpisode} 
          isFavorited={false} 
          size="lg"
        />
      );
      
      const button = screen.getByRole('button');
      expect(button).toHaveClass('p-3');
      
      const icon = button.querySelector('svg');
      expect(icon).toHaveClass('w-6', 'h-6');
    });

    it('should render with custom className', () => {
      const customClass = 'custom-class';
      render(
        <FavoriteButton 
          episode={mockEpisode} 
          isFavorited={false} 
          className={customClass}
        />
      );
      
      const button = screen.getByRole('button');
      expect(button).toHaveClass(customClass);
    });

    it('should show tooltip on hover', async () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={false} showTooltip />);
      
      const button = screen.getByRole('button');
      fireEvent.mouseEnter(button);
      
      await waitFor(() => {
        expect(screen.getByText('收藏此节目')).toBeInTheDocument();
      });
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
        <FavoriteButton 
          episode={mockEpisode} 
          isFavorited={false}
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

      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(mockToast.error).toHaveBeenCalledWith('请先登录');
    });
  });

  describe('Favorite Functionality', () => {
    it('should add to favorites successfully', async () => {
      const mockOnFavoriteChange = jest.fn();
      
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'fav-123',
            userId: 'user-123',
            episodeId: 'episode-123',
          },
        }),
      });

      render(
        <FavoriteButton 
          episode={mockEpisode} 
          isFavorited={false}
          onFavoriteChange={mockOnFavoriteChange}
        />
      );
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3001/api/favorites',
          expect.objectContaining({
            method: 'POST',
            headers: expect.objectContaining({
              'Content-Type': 'application/json',
              'Authorization': 'Bearer mock-token',
            }),
            body: JSON.stringify({ episodeId: 'episode-123' }),
          })
        );
      });

      await waitFor(() => {
        expect(mockOnFavoriteChange).toHaveBeenCalledWith(true);
        expect(mockToast.success).toHaveBeenCalledWith('已添加到收藏');
      });
    });

    it('should handle favorite error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          success: false,
          error: 'Episode not found',
        }),
      });

      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith('收藏失败: Episode not found');
      });
    });

    it('should handle network error during favorite', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith('收藏失败，请重试');
      });
    });

    it('should handle duplicate favorite gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => ({
          success: false,
          error: 'Episode already favorited',
        }),
      });

      const mockOnFavoriteChange = jest.fn();
      render(
        <FavoriteButton 
          episode={mockEpisode} 
          isFavorited={false}
          onFavoriteChange={mockOnFavoriteChange}
        />
      );
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockOnFavoriteChange).toHaveBeenCalledWith(true);
        expect(mockToast.success).toHaveBeenCalledWith('已添加到收藏');
      });
    });
  });

  describe('Unfavorite Functionality', () => {
    it('should remove from favorites successfully', async () => {
      const mockOnFavoriteChange = jest.fn();
      
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'Removed from favorites',
        }),
      });

      render(
        <FavoriteButton 
          episode={mockEpisode} 
          isFavorited={true}
          onFavoriteChange={mockOnFavoriteChange}
        />
      );
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3001/api/favorites/episode/episode-123',
          expect.objectContaining({
            method: 'DELETE',
            headers: expect.objectContaining({
              'Authorization': 'Bearer mock-token',
            }),
          })
        );
      });

      await waitFor(() => {
        expect(mockOnFavoriteChange).toHaveBeenCalledWith(false);
        expect(mockToast.success).toHaveBeenCalledWith('已从收藏中移除');
      });
    });

    it('should handle unfavorite error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          success: false,
          error: 'Favorite not found',
        }),
      });

      render(<FavoriteButton episode={mockEpisode} isFavorited={true} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith('取消收藏失败: Favorite not found');
      });
    });

    it('should handle not favorited episode gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({
          success: false,
          error: 'Episode not in favorites',
        }),
      });

      const mockOnFavoriteChange = jest.fn();
      render(
        <FavoriteButton 
          episode={mockEpisode} 
          isFavorited={true}
          onFavoriteChange={mockOnFavoriteChange}
        />
      );
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockOnFavoriteChange).toHaveBeenCalledWith(false);
        expect(mockToast.success).toHaveBeenCalledWith('已从收藏中移除');
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', expect.stringContaining('收藏'));
      expect(button).toHaveAttribute('type', 'button');
    });

    it('should be keyboard accessible', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();
      
      fireEvent.keyDown(button, { key: 'Enter' });
      expect(button).toBeDisabled(); // Should start processing
    });

    it('should handle space key activation', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.keyDown(button, { key: ' ' });
      
      expect(button).toBeDisabled(); // Should start processing
    });

    it('should have proper disabled state', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={false} disabled />);
      
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });

    it('should have proper focus styles', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveClass('focus:outline-none', 'focus:ring-2');
    });
  });

  describe('Visual States', () => {
    it('should have correct colors for unfavorited state', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      const icon = button.querySelector('svg');
      
      expect(icon).toHaveClass('text-gray-400');
      expect(button).toHaveClass('hover:bg-gray-100');
    });

    it('should have correct colors for favorited state', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={true} />);
      
      const button = screen.getByRole('button');
      const icon = button.querySelector('svg');
      
      expect(icon).toHaveClass('text-red-500');
      expect(button).toHaveClass('hover:bg-red-50');
    });

    it('should show heart outline when not favorited', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const icon = screen.getByRole('button').querySelector('svg path');
      expect(icon).toHaveAttribute('stroke', 'currentColor');
      expect(icon).toHaveAttribute('fill', 'none');
    });

    it('should show filled heart when favorited', () => {
      render(<FavoriteButton episode={mockEpisode} isFavorited={true} />);
      
      const icon = screen.getByRole('button').querySelector('svg path');
      expect(icon).toHaveAttribute('fill', 'currentColor');
    });
  });

  describe('Edge Cases', () => {
    it('should handle missing episode ID', () => {
      const episodeWithoutId = { ...mockEpisode, id: '' };
      
      render(<FavoriteButton episode={episodeWithoutId} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(mockToast.error).toHaveBeenCalledWith('节目信息无效');
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should handle rapid clicks', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: {} }),
      });

      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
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
        <FavoriteButton episode={mockEpisode} isFavorited={false} />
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

    it('should handle malformed API response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invalid: 'response' }),
      });

      render(<FavoriteButton episode={mockEpisode} isFavorited={false} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith('收藏失败，请重试');
      });
    });
  });
});