import React, { useState, useEffect } from 'react';
import { Episode } from '../../types';
import { getEpisodes } from '../../services/episodeService';
import AudioPlayer from '../audio/AudioPlayer';

interface EpisodeListProps {
  channelId: string;
  showAudioPlayer?: boolean;
}

interface EpisodeListState {
  episodes: Episode[];
  loading: boolean;
  error: string | null;
  currentPage: number;
  totalPages: number;
  total: number;
  currentEpisode: Episode | null;
}

const EpisodeList: React.FC<EpisodeListProps> = ({ 
  channelId, 
  showAudioPlayer = true 
}) => {
  const [state, setState] = useState<EpisodeListState>({
    episodes: [],
    loading: true,
    error: null,
    currentPage: 1,
    totalPages: 1,
    total: 0,
    currentEpisode: null,
  });

  const loadEpisodes = async (page: number = 1) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      
      const response = await getEpisodes(channelId, {
        page,
        limit: 10,
      });

      setState(prev => ({
        ...prev,
        episodes: response.episodes,
        currentPage: response.page,
        totalPages: response.totalPages,
        total: response.total,
        loading: false,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: 'Error loading episodes',
      }));
    }
  };

  useEffect(() => {
    loadEpisodes();
  }, [channelId]);

  const handleRetry = () => {
    loadEpisodes(state.currentPage);
  };

  const handlePageChange = (page: number) => {
    loadEpisodes(page);
  };

  const handlePlayEpisode = (episode: Episode) => {
    setState(prev => ({
      ...prev,
      currentEpisode: prev.currentEpisode?.id === episode.id ? null : episode,
    }));
  };

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (state.loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-podcast-primary"></div>
        <span className="ml-3 text-gray-600">Loading episodes...</span>
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">
          <svg className="mx-auto h-12 w-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-lg font-medium">{state.error}</p>
        </div>
        <button
          onClick={handleRetry}
          className="bg-podcast-primary text-white px-4 py-2 rounded-lg hover:bg-podcast-primary-dark transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (state.episodes.length === 0) {
    return (
      <div className="text-center py-12">
        <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
        </svg>
        <p className="text-lg font-medium text-gray-600">No episodes found</p>
        <p className="text-gray-500 mt-2">This channel hasn't published any episodes yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Episodes List */}
      <ul role="list" className="space-y-4">
        {state.episodes.map((episode) => (
          <li key={episode.id} role="listitem" className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start space-x-4">
              {/* Episode Image */}
              <div className="flex-shrink-0">
                <img
                  src={episode.channel.imageUrl}
                  alt={episode.title}
                  className="h-16 w-16 rounded-lg object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = '/api/placeholder/64/64';
                  }}
                />
              </div>

              {/* Episode Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {episode.title}
                    </h3>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                      {episode.description}
                    </p>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <span>{formatDate(episode.publishedAt)}</span>
                      <span>•</span>
                      <span>{formatDuration(episode.duration)}</span>
                    </div>
                  </div>

                  {/* Play Button */}
                  <button
                    onClick={() => handlePlayEpisode(episode)}
                    className="flex-shrink-0 ml-4 p-3 bg-podcast-primary text-white rounded-full hover:bg-podcast-primary-dark transition-colors focus:outline-none focus:ring-2 focus:ring-podcast-primary focus:ring-offset-2"
                    aria-label={state.currentEpisode?.id === episode.id ? 'Pause episode' : 'Play episode'}
                  >
                    {state.currentEpisode?.id === episode.id ? (
                      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 002 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* Pagination */}
      {state.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex flex-1 justify-between sm:hidden">
            <button
              onClick={() => handlePageChange(state.currentPage - 1)}
              disabled={state.currentPage <= 1}
              className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => handlePageChange(state.currentPage + 1)}
              disabled={state.currentPage >= state.totalPages}
              className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing{' '}
                <span className="font-medium">
                  {(state.currentPage - 1) * 10 + 1}
                </span>{' '}
                to{' '}
                <span className="font-medium">
                  {Math.min(state.currentPage * 10, state.total)}
                </span>{' '}
                of{' '}
                <span className="font-medium">{state.total}</span> episodes
              </p>
            </div>
            <div>
              <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                <button
                  onClick={() => handlePageChange(state.currentPage - 1)}
                  disabled={state.currentPage <= 1}
                  className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="sr-only">Previous</span>
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                  </svg>
                </button>

                {/* Page Numbers */}
                {Array.from({ length: Math.min(5, state.totalPages) }, (_, i) => {
                  const pageNumber = Math.max(1, Math.min(state.totalPages - 4, state.currentPage - 2)) + i;
                  if (pageNumber > state.totalPages) return null;
                  
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => handlePageChange(pageNumber)}
                      className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
                        pageNumber === state.currentPage
                          ? 'z-10 bg-podcast-primary text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-podcast-primary'
                          : 'text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                })}

                <button
                  onClick={() => handlePageChange(state.currentPage + 1)}
                  disabled={state.currentPage >= state.totalPages}
                  className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="sr-only">Next</span>
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                  </svg>
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Audio Player */}
      {showAudioPlayer && state.currentEpisode && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
          <AudioPlayer episode={state.currentEpisode} />
        </div>
      )}
    </div>
  );
};

export default EpisodeList;