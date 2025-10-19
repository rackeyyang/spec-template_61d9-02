import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../../../contexts/AuthContext';
import EpisodeList from '../EpisodeList';
import * as episodeService from '../../../services/episodeService';

// Mock the episode service
jest.mock('../../../services/episodeService');
const mockEpisodeService = episodeService as jest.Mocked<typeof episodeService>;

// Mock Howler for audio player
jest.mock('howler', () => ({
  Howl: jest.fn().mockImplementation(() => ({
    play: jest.fn(),
    pause: jest.fn(),
    stop: jest.fn(),
    seek: jest.fn(),
    duration: jest.fn(() => 120),
    on: jest.fn(),
    off: jest.fn(),
    unload: jest.fn(),
  })),
}));

const mockEpisodes = [
  {
    id: '1',
    title: 'Episode 1: Getting Started',
    description: 'An introduction to our podcast series',
    audioUrl: 'https://example.com/audio1.mp3',
    duration: 1800, // 30 minutes
    publishedAt: '2024-01-15T10:00:00Z',
    channelId: 'channel1',
    channel: {
      id: 'channel1',
      name: 'Tech Talk',
      description: 'Technology discussions',
      imageUrl: 'https://example.com/channel1.jpg',
      category: 'Technology',
      subscriberCount: 1000,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    },
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-15T10:00:00Z'
  },
  {
    id: '2',
    title: 'Episode 2: Advanced Topics',
    description: 'Deep dive into advanced concepts',
    audioUrl: 'https://example.com/audio2.mp3',
    duration: 2400, // 40 minutes
    publishedAt: '2024-01-20T10:00:00Z',
    channelId: 'channel1',
    channel: {
      id: 'channel1',
      name: 'Tech Talk',
      description: 'Technology discussions',
      imageUrl: 'https://example.com/channel1.jpg',
      category: 'Technology',
      subscriberCount: 1000,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    },
    createdAt: '2024-01-20T10:00:00Z',
    updatedAt: '2024-01-20T10:00:00Z'
  }
];

const mockUser = {
  id: 'user1',
  username: 'testuser',
  email: 'test@example.com',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z'
};

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {component}
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('EpisodeList Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockEpisodeService.getEpisodes.mockResolvedValue({
      episodes: mockEpisodes,
      total: 2,
      page: 1,
      totalPages: 1
    });
  });

  describe('Rendering', () => {
    it('should render episode list with episodes', async () => {
      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByText('Episode 1: Getting Started')).toBeInTheDocument();
        expect(screen.getByText('Episode 2: Advanced Topics')).toBeInTheDocument();
      });
    });

    it('should display episode durations correctly', async () => {
      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByText('30:00')).toBeInTheDocument(); // 1800 seconds = 30 minutes
        expect(screen.getByText('40:00')).toBeInTheDocument(); // 2400 seconds = 40 minutes
      });
    });

    it('should display episode descriptions', async () => {
      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByText('An introduction to our podcast series')).toBeInTheDocument();
        expect(screen.getByText('Deep dive into advanced concepts')).toBeInTheDocument();
      });
    });

    it('should display published dates', async () => {
      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByText('Jan 15, 2024')).toBeInTheDocument();
        expect(screen.getByText('Jan 20, 2024')).toBeInTheDocument();
      });
    });
  });

  describe('Loading States', () => {
    it('should show loading state initially', () => {
      mockEpisodeService.getEpisodes.mockImplementation(() => new Promise(() => {})); // Never resolves
      
      renderWithProviders(<EpisodeList channelId="channel1" />);
      
      expect(screen.getByText('Loading episodes...')).toBeInTheDocument();
    });

    it('should show empty state when no episodes', async () => {
      mockEpisodeService.getEpisodes.mockResolvedValue({
        episodes: [],
        total: 0,
        page: 1,
        totalPages: 0
      });

      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByText('No episodes found')).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('should display error message when API call fails', async () => {
      const errorMessage = 'Failed to load episodes';
      mockEpisodeService.getEpisodes.mockRejectedValue(new Error(errorMessage));

      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByText('Error loading episodes')).toBeInTheDocument();
      });
    });

    it('should show retry button on error', async () => {
      mockEpisodeService.getEpisodes.mockRejectedValue(new Error('Network error'));

      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByText('Retry')).toBeInTheDocument();
      });
    });

    it('should retry loading episodes when retry button is clicked', async () => {
      mockEpisodeService.getEpisodes
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          episodes: mockEpisodes,
          total: 2,
          page: 1,
          totalPages: 1
        });

      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByText('Retry')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Retry'));

      await waitFor(() => {
        expect(screen.getByText('Episode 1: Getting Started')).toBeInTheDocument();
      });

      expect(mockEpisodeService.getEpisodes).toHaveBeenCalledTimes(2);
    });
  });

  describe('Audio Playback', () => {
    it('should show play button for each episode', async () => {
      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        const playButtons = screen.getAllByLabelText(/play episode/i);
        expect(playButtons).toHaveLength(2);
      });
    });

    it('should handle play button click', async () => {
      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        const playButtons = screen.getAllByLabelText(/play episode/i);
        fireEvent.click(playButtons[0]);
      });

      // Verify that the play button changes to pause button
      await waitFor(() => {
        expect(screen.getByLabelText(/pause episode/i)).toBeInTheDocument();
      });
    });
  });

  describe('Pagination', () => {
    it('should show pagination when there are multiple pages', async () => {
      mockEpisodeService.getEpisodes.mockResolvedValue({
        episodes: mockEpisodes,
        total: 20,
        page: 1,
        totalPages: 2
      });

      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByText('Next')).toBeInTheDocument();
      });
    });

    it('should load next page when next button is clicked', async () => {
      mockEpisodeService.getEpisodes
        .mockResolvedValueOnce({
          episodes: mockEpisodes,
          total: 20,
          page: 1,
          totalPages: 2
        })
        .mockResolvedValueOnce({
          episodes: [mockEpisodes[1]],
          total: 20,
          page: 2,
          totalPages: 2
        });

      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByText('Next')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Next'));

      await waitFor(() => {
        expect(mockEpisodeService.getEpisodes).toHaveBeenCalledWith('channel1', { page: 2, limit: 10 });
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', async () => {
      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByRole('list')).toBeInTheDocument();
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
      });
    });

    it('should support keyboard navigation', async () => {
      renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        const playButtons = screen.getAllByLabelText(/play episode/i);
        playButtons[0].focus();
        expect(playButtons[0]).toHaveFocus();
      });
    });
  });

  describe('Performance', () => {
    it('should not re-render unnecessarily', async () => {
      const { rerender } = renderWithProviders(<EpisodeList channelId="channel1" />);

      await waitFor(() => {
        expect(screen.getByText('Episode 1: Getting Started')).toBeInTheDocument();
      });

      // Re-render with same props
      rerender(
        <BrowserRouter>
          <AuthProvider>
            <EpisodeList channelId="channel1" />
          </AuthProvider>
        </BrowserRouter>
      );

      // Should not make additional API calls
      expect(mockEpisodeService.getEpisodes).toHaveBeenCalledTimes(1);
    });
  });
});