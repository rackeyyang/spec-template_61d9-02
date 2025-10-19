import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Howl } from 'howler';
import { Episode } from '../../types';

interface AudioPlayerProps {
  episode: Episode;
  onProgressUpdate?: (progress: number) => void;
  className?: string;
}

interface AudioPlayerState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isLoading: boolean;
  error: string | null;
  playbackRate: number;
}

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

const AudioPlayer: React.FC<AudioPlayerProps> = ({ 
  episode, 
  onProgressUpdate,
  className = '' 
}) => {
  const [state, setState] = useState<AudioPlayerState>({
    isPlaying: false,
    currentTime: 0,
    duration: episode.duration || 0,
    volume: 1,
    isMuted: false,
    isLoading: false,
    error: null,
    playbackRate: 1,
  });

  const howlRef = useRef<Howl | null>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize Howler instance
  useEffect(() => {
    if (!episode.audioUrl) return;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    const sound = new Howl({
      src: [episode.audioUrl],
      html5: true,
      preload: true,
      volume: state.volume,
      rate: state.playbackRate,
      onload: () => {
        setState(prev => ({
          ...prev,
          isLoading: false,
          duration: sound.duration() || episode.duration || 0,
        }));
      },
      onloaderror: () => {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'Error loading audio file',
        }));
      },
      onplay: () => {
        setState(prev => ({ ...prev, isPlaying: true }));
        startProgressTracking();
      },
      onpause: () => {
        setState(prev => ({ ...prev, isPlaying: false }));
        stopProgressTracking();
      },
      onstop: () => {
        setState(prev => ({ ...prev, isPlaying: false, currentTime: 0 }));
        stopProgressTracking();
      },
      onend: () => {
        setState(prev => ({ ...prev, isPlaying: false, currentTime: 0 }));
        stopProgressTracking();
      },
      onseek: () => {
        updateCurrentTime();
      },
    });

    howlRef.current = sound;

    return () => {
      if (howlRef.current) {
        howlRef.current.unload();
      }
      stopProgressTracking();
    };
  }, [episode.audioUrl]);

  // Update volume when state changes
  useEffect(() => {
    if (howlRef.current) {
      howlRef.current.volume(state.isMuted ? 0 : state.volume);
    }
  }, [state.volume, state.isMuted]);

  // Update playback rate when state changes
  useEffect(() => {
    if (howlRef.current) {
      howlRef.current.rate(state.playbackRate);
    }
  }, [state.playbackRate]);

  const startProgressTracking = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    progressIntervalRef.current = setInterval(() => {
      updateCurrentTime();
    }, 1000);
  }, []);

  const stopProgressTracking = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  }, []);

  const updateCurrentTime = useCallback(() => {
    if (howlRef.current && howlRef.current.playing()) {
      const currentTime = howlRef.current.seek() as number;
      setState(prev => ({ ...prev, currentTime }));
      
      if (onProgressUpdate) {
        onProgressUpdate(currentTime);
      }
    }
  }, [onProgressUpdate]);

  const handlePlay = () => {
    if (!howlRef.current) return;

    if (state.isPlaying) {
      howlRef.current.pause();
    } else {
      howlRef.current.play();
    }
  };

  const handleStop = () => {
    if (!howlRef.current) return;
    howlRef.current.stop();
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!howlRef.current) return;

    const seekTime = parseFloat(event.target.value);
    howlRef.current.seek(seekTime);
    setState(prev => ({ ...prev, currentTime: seekTime }));
  };

  const handleVolumeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(event.target.value);
    setState(prev => ({ ...prev, volume: newVolume, isMuted: false }));
  };

  const handleMuteToggle = () => {
    setState(prev => ({ ...prev, isMuted: !prev.isMuted }));
  };

  const handleSpeedChange = () => {
    const currentIndex = PLAYBACK_RATES.indexOf(state.playbackRate);
    const nextIndex = (currentIndex + 1) % PLAYBACK_RATES.length;
    const newRate = PLAYBACK_RATES[nextIndex];
    setState(prev => ({ ...prev, playbackRate: newRate }));
  };

  const handleRetry = () => {
    if (howlRef.current) {
      howlRef.current.unload();
    }
    
    // Re-initialize the audio
    setState(prev => ({ ...prev, error: null, isLoading: true }));
    
    // Trigger re-initialization by updating the episode
    const sound = new Howl({
      src: [episode.audioUrl],
      html5: true,
      preload: true,
      volume: state.volume,
      rate: state.playbackRate,
      onload: () => {
        setState(prev => ({
          ...prev,
          isLoading: false,
          duration: sound.duration() || episode.duration || 0,
        }));
      },
      onloaderror: () => {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'Error loading audio file',
        }));
      },
    });

    howlRef.current = sound;
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    switch (event.code) {
      case 'Space':
        event.preventDefault();
        handlePlay();
        break;
      case 'ArrowLeft':
        event.preventDefault();
        if (howlRef.current) {
          const currentSeek = howlRef.current.seek() as number;
          const newSeek = Math.max(0, currentSeek - 10);
          howlRef.current.seek(newSeek);
          setState(prev => ({ ...prev, currentTime: newSeek }));
        }
        break;
      case 'ArrowRight':
        event.preventDefault();
        if (howlRef.current) {
          const currentSeek = howlRef.current.seek() as number;
          const newSeek = Math.min(state.duration, currentSeek + 10);
          howlRef.current.seek(newSeek);
          setState(prev => ({ ...prev, currentTime: newSeek }));
        }
        break;
    }
  };

  if (state.error) {
    return (
      <div className={`bg-white border border-red-200 rounded-lg p-4 ${className}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">{episode.title}</p>
              <p className="text-sm text-red-600">{state.error}</p>
            </div>
          </div>
          <button
            onClick={handleRetry}
            className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`bg-white border border-gray-200 rounded-lg p-4 shadow-sm ${className}`}
      role="region"
      aria-label="Audio player"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div className="flex items-center space-x-4">
        {/* Episode Image */}
        <div className="flex-shrink-0">
          <img
            src={episode.channel.imageUrl}
            alt={episode.title}
            className="w-16 h-16 rounded-lg object-cover"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = '/api/placeholder/64/64';
            }}
          />
        </div>

        {/* Episode Info */}
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-gray-900 truncate">{episode.title}</h4>
          <p className="text-sm text-gray-600 truncate">{episode.channel.name}</p>
        </div>

        {/* Controls */}
        <div className="flex items-center space-x-3">
          {/* Play/Pause Button */}
          <button
            onClick={handlePlay}
            disabled={state.isLoading}
            className="w-10 h-10 bg-podcast-primary text-white rounded-full flex items-center justify-center hover:bg-podcast-primary-dark transition-colors focus:outline-none focus:ring-2 focus:ring-podcast-primary focus:ring-offset-2 disabled:opacity-50"
            aria-label={state.isPlaying ? 'Pause' : 'Play'}
          >
            {state.isLoading ? (
              <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : state.isPlaying ? (
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 002 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="h-5 w-5 ml-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
              </svg>
            )}
          </button>

          {/* Stop Button */}
          <button
            onClick={handleStop}
            disabled={state.isLoading}
            className="w-8 h-8 text-gray-600 hover:text-gray-900 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50"
            aria-label="Stop"
          >
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
            </svg>
          </button>

          {/* Speed Control */}
          <button
            onClick={handleSpeedChange}
            className="px-2 py-1 text-xs font-medium text-gray-600 hover:text-gray-900 border border-gray-300 rounded hover:border-gray-400 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
          >
            {state.playbackRate}x
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-4">
        <div className="flex items-center space-x-3">
          <span className="text-xs text-gray-500 w-12 text-right">
            {formatTime(state.currentTime)}
          </span>
          
          <div className="flex-1">
            <input
              type="range"
              min="0"
              max={state.duration}
              value={state.currentTime}
              onChange={handleSeek}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
              aria-label="Seek audio position"
              aria-valuemin={0}
              aria-valuemax={state.duration}
              aria-valuenow={state.currentTime}
            />
          </div>
          
          <span className="text-xs text-gray-500 w-12">
            {formatTime(state.duration)}
          </span>
        </div>
      </div>

      {/* Volume Control */}
      <div className="mt-3 flex items-center space-x-3">
        <button
          onClick={handleMuteToggle}
          className="text-gray-600 hover:text-gray-900 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
          aria-label={state.isMuted ? 'Unmute' : 'Mute'}
        >
          {state.isMuted || state.volume === 0 ? (
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.797L4.828 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.828l3.555-3.797A1 1 0 019.383 3.076zM12.293 7.293a1 1 0 011.414 0L15 8.586l1.293-1.293a1 1 0 111.414 1.414L16.414 10l1.293 1.293a1 1 0 01-1.414 1.414L15 11.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 10l-1.293-1.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.797L4.828 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.828l3.555-3.797A1 1 0 019.383 3.076zM12 8a1 1 0 011 1v2a1 1 0 11-2 0V9a1 1 0 011-1zm2-2a1 1 0 011 1v6a1 1 0 11-2 0V7a1 1 0 011-1zm2-2a1 1 0 011 1v10a1 1 0 11-2 0V5a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
          )}
        </button>

        <div className="flex-1 max-w-24">
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={state.isMuted ? 0 : state.volume}
            onChange={handleVolumeChange}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
            aria-label="Volume control"
          />
        </div>
      </div>

      {/* Custom slider styles */}
      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          border: 2px solid #ffffff;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }

        .slider::-moz-range-thumb {
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          border: 2px solid #ffffff;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }

        .slider::-webkit-slider-track {
          height: 8px;
          border-radius: 4px;
          background: linear-gradient(
            to right,
            #3b82f6 0%,
            #3b82f6 ${(state.currentTime / state.duration) * 100}%,
            #e5e7eb ${(state.currentTime / state.duration) * 100}%,
            #e5e7eb 100%
          );
        }
      `}</style>
    </div>
  );
};

export default AudioPlayer;