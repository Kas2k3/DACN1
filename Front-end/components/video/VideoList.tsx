'use client';

import { VideoInfo } from '@/lib/types';
import { formatDuration } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { Clock, CheckCircle, Loader, XCircle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface VideoListProps {
  videos: VideoInfo[];
  selectedVideo: VideoInfo | null;
  onSelect: (video: VideoInfo) => void;
  loading?: boolean;
}

export function VideoList({ videos, selectedVideo, onSelect, loading }: VideoListProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="p-6 text-center text-gray-400">
        <p>Chưa có video nào</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="divide-y">
        {videos.map((video) => (
          <button
            key={video.id}
            onClick={() => onSelect(video)}
            className={cn(
              'w-full p-4 text-left hover:bg-gray-50 transition',
              selectedVideo?.id === video.id && 'bg-blue-50 border-l-4 border-blue-600'
            )}
          >
            <div className="flex items-start gap-3">
              {/* Status Icon */}
              <div className="mt-1">
                {video.status === 'ready' && (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                )}
                {video.status === 'processing' && (
                  <Loader className="w-5 h-5 text-blue-600 animate-spin" />
                )}
                {video.status === 'error' && (
                  <XCircle className="w-5 h-5 text-red-600" />
                )}
              </div>

              {/* Video Info */}
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-gray-900 truncate">
                  {video.title}
                </h3>
                
                {video.description && (
                  <p className="text-sm text-gray-500 line-clamp-2 mt-1">
                    {video.description}
                  </p>
                )}

                <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatDuration(video.duration)}
                  </span>
                  
                  {video.status === 'processing' && (
                    <span className="text-blue-600">Đang xử lý...</span>
                  )}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </ScrollArea>
  );
}
