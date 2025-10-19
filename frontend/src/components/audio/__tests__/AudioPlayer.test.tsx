import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../../../contexts/AuthContext';
import AudioPlayer from '../AudioPlayer';

// Mock Howler
const mockHowl = {
  play: jest.fn(),
  pause: jest.fn(),
  stop: jest.fn(),
  seek: jest.fn(),
  duration: jest.fn(() => 120),
  on: jest.fn(),
  off: jest.fn(),
  unload: jest.fn(),
  playing: jest.fn(() => false),
  volume: jest.fn(),
};

jest.mock('howler', () => ({
  Howl: jest.fn().mockImplementation(() => mockHowl),
}));

const mockEpisode = {
  id: '1',
  title: 'Test Episode',
  description: 'A test episode for audio player',
  audioUrl: 'https://example.com/audio.mp3',
  duration: 1800, // 30 minutes
  publishedAt: '2024-01-15T10:00:00Z',
  channelId: 'channel1',
  channel: {
    id: 'channel1',
    name: 'Test Channel',
    description: 'A test channel',
    imageUrl: 'https://example.com/channel.jpg',
    category: 'Technology',
    subscriberCount: 1000,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  createdAt: '2024-01-15T10:00:00Z',
  updatedAt: '2024-01-15T10:00:00Z'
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

describe('AudioPlayer Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHowl.playing.mockReturnValue(false);
    mockHowl.duration.mockReturnValue(120);
  });

  describe('Rendering', () => {
    it('should render audio player with episode information', () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      expect(screen.getByText('Test Episode')).toBeInTheDocument();
      expect(screen.getByText('Test Channel')).toBeInTheDocument();
      expect(screen.getByAltText('Test Episode')).toBeInTheDocument();
    });

    it('should show play button initially', () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      expect(screen.getByLabelText('Play')).toBeInTheDocument();
      expect(screen.queryByLabelText('Pause')).not.toBeInTheDocument();
    });

    it('should display duration correctly', () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      expect(screen.getByText('30:00')).toBeInTheDocument(); // 1800 seconds = 30 minutes
    });

    it('should show progress bar', () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      expect(screen.getByRole('slider', { name: /seek/i })).toBeInTheDocument();
    });
  });

  describe('Audio Controls', () => {
    it('should play audio when play button is clicked', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      const playButton = screen.getByLabelText('Play');
      fireEvent.click(playButton);

      await waitFor(() => {
        expect(mockHowl.play).toHaveBeenCalled();
      });
    });

    it('should pause audio when pause button is clicked', async () => {
      mockHowl.playing.mockReturnValue(true);
      
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      // Simulate playing state
      act(() => {
        const onPlay = mockHowl.on.mock.calls.find(call => call[0] === 'play')?.[1];
        if (onPlay) onPlay();
      });

      await waitFor(() => {
        expect(screen.getByLabelText('Pause')).toBeInTheDocument();
      });

      const pauseButton = screen.getByLabelText('Pause');
      fireEvent.click(pauseButton);

      await waitFor(() => {
        expect(mockHowl.pause).toHaveBeenCalled();
      });
    });

    it('should stop audio when stop button is clicked', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      const stopButton = screen.getByLabelText('Stop');
      fireEvent.click(stopButton);

      await waitFor(() => {
        expect(mockHowl.stop).toHaveBeenCalled();
      });
    });

    it('should seek to position when progress bar is clicked', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      const progressBar = screen.getByRole('slider', { name: /seek/i });
      
      // Simulate seeking to 50% (60 seconds out of 120)
      fireEvent.change(progressBar, { target: { value: '60' } });

      await waitFor(() => {
        expect(mockHowl.seek).toHaveBeenCalledWith(60);
      });
    });
  });

  describe('Volume Control', () => {
    it('should show volume control', () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      expect(screen.getByRole('slider', { name: /volume/i })).toBeInTheDocument();
    });

    it('should change volume when volume slider is moved', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      const volumeSlider = screen.getByRole('slider', { name: /volume/i });
      
      fireEvent.change(volumeSlider, { target: { value: '0.5' } });

      await waitFor(() => {
        expect(mockHowl.volume).toHaveBeenCalledWith(0.5);
      });
    });

    it('should mute/unmute when volume button is clicked', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      const muteButton = screen.getByLabelText(/mute|unmute/i);
      fireEvent.click(muteButton);

      await waitFor(() => {
        expect(mockHowl.volume).toHaveBeenCalledWith(0);
      });
    });
  });

  describe('Playback Speed', () => {
    it('should show playback speed control', () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      expect(screen.getByText('1x')).toBeInTheDocument();
    });

    it('should change playback speed when speed button is clicked', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      const speedButton = screen.getByText('1x');
      fireEvent.click(speedButton);

      await waitFor(() => {
        expect(screen.getByText('1.25x')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('1.25x'));

      await waitFor(() => {
        expect(screen.getByText('1.5x')).toBeInTheDocument();
      });
    });

    it('should cycle through speed options', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      const speedButton = screen.getByText('1x');
      
      // Click through all speed options
      fireEvent.click(speedButton); // 1x -> 1.25x
      fireEvent.click(screen.getByText('1.25x')); // 1.25x -> 1.5x
      fireEvent.click(screen.getByText('1.5x')); // 1.5x -> 2x
      fireEvent.click(screen.getByText('2x')); // 2x -> 0.75x
      fireEvent.click(screen.getByText('0.75x')); // 0.75x -> 1x

      await waitFor(() => {
        expect(screen.getByText('1x')).toBeInTheDocument();
      });
    });
  });

  describe('Time Display', () => {
    it('should show current time and total duration', () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      expect(screen.getByText('0:00')).toBeInTheDocument(); // Current time
      expect(screen.getByText('30:00')).toBeInTheDocument(); // Total duration
    });

    it('should update current time during playback', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      // Simulate time update
      act(() => {
        const onSeek = mockHowl.on.mock.calls.find(call => call[0] === 'seek')?.[1];
        if (onSeek) onSeek();
      });

      // Mock current position
      mockHowl.seek = jest.fn(() => 30); // 30 seconds

      act(() => {
        const onPlay = mockHowl.on.mock.calls.find(call => call[0] === 'play')?.[1];
        if (onPlay) onPlay();
      });

      await waitFor(() => {
        // Time should be updated (this would be handled by the component's timer)
        expect(screen.getByText(/0:30|30/)).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle audio loading errors', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      // Simulate load error
      act(() => {
        const onLoadError = mockHowl.on.mock.calls.find(call => call[0] === 'loaderror')?.[1];
        if (onLoadError) onLoadError();
      });

      await waitFor(() => {
        expect(screen.getByText(/error loading audio/i)).toBeInTheDocument();
      });
    });

    it('should show retry button on error', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      // Simulate load error
      act(() => {
        const onLoadError = mockHowl.on.mock.calls.find(call => call[0] === 'loaderror')?.[1];
        if (onLoadError) onLoadError();
      });

      await waitFor(() => {
        expect(screen.getByText('Retry')).toBeInTheDocument();
      });
    });
  });

  describe('Keyboard Controls', () => {
    it('should support spacebar for play/pause', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      const player = screen.getByRole('region', { name: /audio player/i });
      
      fireEvent.keyDown(player, { key: ' ', code: 'Space' });

      await waitFor(() => {
        expect(mockHowl.play).toHaveBeenCalled();
      });
    });

    it('should support arrow keys for seeking', async () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      const player = screen.getByRole('region', { name: /audio player/i });
      
      // Mock current seek position
      mockHowl.seek = jest.fn(() => 30);

      fireEvent.keyDown(player, { key: 'ArrowRight', code: 'ArrowRight' });

      await waitFor(() => {
        expect(mockHowl.seek).toHaveBeenCalledWith(40); // +10 seconds
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      expect(screen.getByRole('region', { name: /audio player/i })).toBeInTheDocument();
      expect(screen.getByLabelText('Play')).toBeInTheDocument();
      expect(screen.getByLabelText('Stop')).toBeInTheDocument();
      expect(screen.getByRole('slider', { name: /seek/i })).toBeInTheDocument();
      expect(screen.getByRole('slider', { name: /volume/i })).toBeInTheDocument();
    });

    it('should support screen readers', () => {
      renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      const progressBar = screen.getByRole('slider', { name: /seek/i });
      expect(progressBar).toHaveAttribute('aria-valuemin', '0');
      expect(progressBar).toHaveAttribute('aria-valuemax', '1800');
      expect(progressBar).toHaveAttribute('aria-valuenow', '0');
    });
  });

  describe('Component Lifecycle', () => {
    it('should cleanup audio on unmount', () => {
      const { unmount } = renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      unmount();

      expect(mockHowl.unload).toHaveBeenCalled();
    });

    it('should handle episode change', async () => {
      const { rerender } = renderWithProviders(<AudioPlayer episode={mockEpisode} />);

      const newEpisode = { ...mockEpisode, id: '2', title: 'New Episode' };

      rerender(
        <BrowserRouter>
          <AuthProvider>
            <AudioPlayer episode={newEpisode} />
          </AuthProvider>
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('New Episode')).toBeInTheDocument();
      });

      expect(mockHowl.unload).toHaveBeenCalled();
    });
  });
});