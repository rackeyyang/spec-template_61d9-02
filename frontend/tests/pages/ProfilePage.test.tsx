import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../../src/contexts/AuthContext';
import ProfilePage from '../../src/pages/ProfilePage';
import * as profileService from '../../src/services/profileService';

// Mock the profile service
jest.mock('../../src/services/profileService');
const mockProfileService = profileService as jest.Mocked<typeof profileService>;

// Mock the auth context
const mockUser = {
  id: 'user-1',
  username: 'testuser',
  email: 'test@example.com',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

const mockProfileData = {
  user: mockUser,
  statistics: {
    subscriptionsCount: 15,
    favoritesCount: 8,
    listenHistoryCount: 42,
    totalListenTime: 18000, // 5 hours
  },
};

const mockSubscriptions = [
  {
    id: 'sub-1',
    subscribedAt: '2024-01-01T00:00:00Z',
    channel: {
      id: 'channel-1',
      name: 'Tech Talk',
      description: 'Technology discussions',
      imageUrl: 'https://example.com/tech.jpg',
      category: 'Technology',
      subscriberCount: 1000,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    },
  },
];

const mockFavorites = [
  {
    id: 'fav-1',
    favoritedAt: '2024-01-01T00:00:00Z',
    episode: {
      id: 'episode-1',
      title: 'Great Episode',
      description: 'An amazing episode',
      audioUrl: 'https://example.com/audio.mp3',
      duration: 1800,
      publishedAt: '2024-01-01T00:00:00Z',
      channel: {
        id: 'channel-1',
        name: 'Tech Talk',
        imageUrl: 'https://example.com/tech.jpg',
      },
    },
  },
];

const mockListenHistory = [
  {
    id: 'history-1',
    progressSeconds: 900,
    completed: false,
    lastListenedAt: '2024-01-15T10:00:00Z',
    listenCount: 2,
    episode: {
      id: 'episode-1',
      title: 'Recent Episode',
      description: 'Recently listened episode',
      audioUrl: 'https://example.com/recent.mp3',
      duration: 1800,
      publishedAt: '2024-01-10T00:00:00Z',
      channel: {
        id: 'channel-1',
        name: 'Tech Talk',
        imageUrl: 'https://example.com/tech.jpg',
      },
    },
  },
];

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {component}
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('ProfilePage Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockProfileService.getProfile.mockResolvedValue(mockProfileData);
    mockProfileService.getSubscriptions.mockResolvedValue({
      subscriptions: mockSubscriptions,
      total: 1,
      page: 1,
      totalPages: 1,
    });
    mockProfileService.getFavorites.mockResolvedValue({
      favorites: mockFavorites,
      total: 1,
      page: 1,
      totalPages: 1,
    });
    mockProfileService.getListenHistory.mockResolvedValue({
      history: mockListenHistory,
      total: 1,
      page: 1,
      totalPages: 1,
    });
  });

  describe('Rendering', () => {
    it('should render profile page with user information', async () => {
      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByText('个人中心')).toBeInTheDocument();
        expect(screen.getByText('testuser')).toBeInTheDocument();
        expect(screen.getByText('test@example.com')).toBeInTheDocument();
      });
    });

    it('should display user statistics', async () => {
      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByText('15')).toBeInTheDocument(); // subscriptions
        expect(screen.getByText('8')).toBeInTheDocument(); // favorites
        expect(screen.getByText('42')).toBeInTheDocument(); // listen history
        expect(screen.getByText('5h 0m')).toBeInTheDocument(); // total listen time
      });
    });

    it('should show loading state initially', () => {
      mockProfileService.getProfile.mockImplementation(() => new Promise(() => {})); // Never resolves
      
      renderWithProviders(<ProfilePage />);
      
      expect(screen.getByText('Loading profile...')).toBeInTheDocument();
    });

    it('should display error message when profile loading fails', async () => {
      const errorMessage = 'Failed to load profile';
      mockProfileService.getProfile.mockRejectedValue(new Error(errorMessage));

      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByText('Error loading profile')).toBeInTheDocument();
      });
    });
  });

  describe('Tab Navigation', () => {
    it('should show overview tab by default', async () => {
      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByText('概览')).toHaveClass('border-primary-500', 'text-primary-600');
      });
    });

    it('should switch to subscriptions tab when clicked', async () => {
      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByText('概览')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('订阅'));

      await waitFor(() => {
        expect(screen.getByText('订阅')).toHaveClass('border-primary-500', 'text-primary-600');
        expect(screen.getByText('Tech Talk')).toBeInTheDocument();
      });
    });

    it('should switch to favorites tab when clicked', async () => {
      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByText('概览')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('收藏'));

      await waitFor(() => {
        expect(screen.getByText('收藏')).toHaveClass('border-primary-500', 'text-primary-600');
        expect(screen.getByText('Great Episode')).toBeInTheDocument();
      });
    });

    it('should switch to history tab when clicked', async () => {
      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByText('概览')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('历史'));

      await waitFor(() => {
        expect(screen.getByText('历史')).toHaveClass('border-primary-500', 'text-primary-600');
        expect(screen.getByText('Recent Episode')).toBeInTheDocument();
      });
    });

    it('should switch to settings tab when clicked', async () => {
      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByText('概览')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('设置'));

      await waitFor(() => {
        expect(screen.getByText('设置')).toHaveClass('border-primary-500', 'text-primary-600');
        expect(screen.getByText('编辑个人资料')).toBeInTheDocument();
      });
    });
  });

  describe('Profile Editing', () => {
    it('should show edit form when edit button is clicked', async () => {
      renderWithProviders(<ProfilePage />);

      // Switch to settings tab
      await waitFor(() => {
        fireEvent.click(screen.getByText('设置'));
      });

      await waitFor(() => {
        expect(screen.getByDisplayValue('testuser')).toBeInTheDocument();
        expect(screen.getByDisplayValue('test@example.com')).toBeInTheDocument();
      });
    });

    it('should update profile when form is submitted', async () => {
      const updatedProfile = {
        ...mockProfileData,
        user: { ...mockUser, username: 'updateduser' },
      };

      mockProfileService.updateProfile.mockResolvedValue(updatedProfile);

      renderWithProviders(<ProfilePage />);

      // Switch to settings tab
      await waitFor(() => {
        fireEvent.click(screen.getByText('设置'));
      });

      // Update username
      const usernameInput = screen.getByDisplayValue('testuser');
      fireEvent.change(usernameInput, { target: { value: 'updateduser' } });

      // Submit form
      fireEvent.click(screen.getByText('保存更改'));

      await waitFor(() => {
        expect(mockProfileService.updateProfile).toHaveBeenCalledWith({
          username: 'updateduser',
          email: 'test@example.com',
        });
      });
    });

    it('should show validation errors for invalid input', async () => {
      renderWithProviders(<ProfilePage />);

      // Switch to settings tab
      await waitFor(() => {
        fireEvent.click(screen.getByText('设置'));
      });

      // Clear username (invalid)
      const usernameInput = screen.getByDisplayValue('testuser');
      fireEvent.change(usernameInput, { target: { value: '' } });

      // Submit form
      fireEvent.click(screen.getByText('保存更改'));

      await waitFor(() => {
        expect(screen.getByText('用户名不能为空')).toBeInTheDocument();
      });
    });

    it('should handle profile update errors', async () => {
      mockProfileService.updateProfile.mockRejectedValue(new Error('Update failed'));

      renderWithProviders(<ProfilePage />);

      // Switch to settings tab
      await waitFor(() => {
        fireEvent.click(screen.getByText('设置'));
      });

      // Submit form
      fireEvent.click(screen.getByText('保存更改'));

      await waitFor(() => {
        expect(screen.getByText('更新失败，请重试')).toBeInTheDocument();
      });
    });
  });

  describe('Subscriptions Management', () => {
    it('should load and display subscriptions', async () => {
      renderWithProviders(<ProfilePage />);

      fireEvent.click(screen.getByText('订阅'));

      await waitFor(() => {
        expect(mockProfileService.getSubscriptions).toHaveBeenCalledWith(1, 10);
        expect(screen.getByText('Tech Talk')).toBeInTheDocument();
        expect(screen.getByText('Technology discussions')).toBeInTheDocument();
      });
    });

    it('should handle empty subscriptions list', async () => {
      mockProfileService.getSubscriptions.mockResolvedValue({
        subscriptions: [],
        total: 0,
        page: 1,
        totalPages: 0,
      });

      renderWithProviders(<ProfilePage />);

      fireEvent.click(screen.getByText('订阅'));

      await waitFor(() => {
        expect(screen.getByText('暂无订阅频道')).toBeInTheDocument();
      });
    });

    it('should support pagination for subscriptions', async () => {
      mockProfileService.getSubscriptions.mockResolvedValue({
        subscriptions: mockSubscriptions,
        total: 25,
        page: 1,
        totalPages: 3,
      });

      renderWithProviders(<ProfilePage />);

      fireEvent.click(screen.getByText('订阅'));

      await waitFor(() => {
        expect(screen.getByText('下一页')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('下一页'));

      await waitFor(() => {
        expect(mockProfileService.getSubscriptions).toHaveBeenCalledWith(2, 10);
      });
    });
  });

  describe('Favorites Management', () => {
    it('should load and display favorites', async () => {
      renderWithProviders(<ProfilePage />);

      fireEvent.click(screen.getByText('收藏'));

      await waitFor(() => {
        expect(mockProfileService.getFavorites).toHaveBeenCalledWith(1, 10);
        expect(screen.getByText('Great Episode')).toBeInTheDocument();
        expect(screen.getByText('An amazing episode')).toBeInTheDocument();
      });
    });

    it('should handle empty favorites list', async () => {
      mockProfileService.getFavorites.mockResolvedValue({
        favorites: [],
        total: 0,
        page: 1,
        totalPages: 0,
      });

      renderWithProviders(<ProfilePage />);

      fireEvent.click(screen.getByText('收藏'));

      await waitFor(() => {
        expect(screen.getByText('暂无收藏节目')).toBeInTheDocument();
      });
    });
  });

  describe('Listen History', () => {
    it('should load and display listen history', async () => {
      renderWithProviders(<ProfilePage />);

      fireEvent.click(screen.getByText('历史'));

      await waitFor(() => {
        expect(mockProfileService.getListenHistory).toHaveBeenCalledWith(1, 10);
        expect(screen.getByText('Recent Episode')).toBeInTheDocument();
        expect(screen.getByText('50%')).toBeInTheDocument(); // 900/1800 = 50%
      });
    });

    it('should show progress bar for partially listened episodes', async () => {
      renderWithProviders(<ProfilePage />);

      fireEvent.click(screen.getByText('历史'));

      await waitFor(() => {
        const progressBar = screen.getByRole('progressbar');
        expect(progressBar).toHaveAttribute('aria-valuenow', '50');
      });
    });

    it('should handle empty listen history', async () => {
      mockProfileService.getListenHistory.mockResolvedValue({
        history: [],
        total: 0,
        page: 1,
        totalPages: 0,
      });

      renderWithProviders(<ProfilePage />);

      fireEvent.click(screen.getByText('历史'));

      await waitFor(() => {
        expect(screen.getByText('暂无收听历史')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels and roles', async () => {
      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByRole('tablist')).toBeInTheDocument();
        expect(screen.getAllByRole('tab')).toHaveLength(5); // 5 tabs
        expect(screen.getByRole('tabpanel')).toBeInTheDocument();
      });
    });

    it('should support keyboard navigation', async () => {
      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        const firstTab = screen.getByText('概览');
        firstTab.focus();
        expect(firstTab).toHaveFocus();
      });
    });
  });

  describe('Responsive Design', () => {
    it('should adapt layout for mobile screens', async () => {
      // Mock window.innerWidth
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375, // Mobile width
      });

      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByText('个人中心')).toBeInTheDocument();
      });

      // Check that mobile-specific classes are applied
      const container = screen.getByText('个人中心').closest('div');
      expect(container).toHaveClass('px-4'); // Mobile padding
    });
  });

  describe('Error Handling', () => {
    it('should show retry button on error', async () => {
      mockProfileService.getProfile.mockRejectedValue(new Error('Network error'));

      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByText('重试')).toBeInTheDocument();
      });
    });

    it('should retry loading profile when retry button is clicked', async () => {
      mockProfileService.getProfile
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce(mockProfileData);

      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByText('重试')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('重试'));

      await waitFor(() => {
        expect(screen.getByText('testuser')).toBeInTheDocument();
      });

      expect(mockProfileService.getProfile).toHaveBeenCalledTimes(2);
    });
  });
});