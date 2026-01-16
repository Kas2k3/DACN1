'use client';

import { useRef, useEffect } from 'react';
import { VideoInfo } from '@/lib/types';
import { Video } from 'lucide-react';

interface VideoPlayerProps {
  video: VideoInfo;
}

export function VideoPlayer({ video }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Expose seek function globally for chat to use
  useEffect(() => {
    if (videoRef.current) {
      (window as any).seekVideo = (time: number) => {
        if (videoRef.current) {
          videoRef.current.currentTime = time;
          videoRef.current.play();
        }
      };
    }
  }, []);

  // ✅ BUILD FULL VIDEO URL
  const getFullVideoUrl = () => {
    if (!video.videoUrl) return null;

    // If already full URL
    if (video.videoUrl.startsWith('http://') || video.videoUrl.startsWith('https://')) {
      return video.videoUrl;
    }

    // Build full URL from API base
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    return `${apiUrl}${video.videoUrl}`;
  };

  const fullVideoUrl = getFullVideoUrl();

  // ✅ DEBUG LOGS
  console.log('🎬 Video Info:', {
    id: video.id,
    status: video.status,
    videoUrl: video.videoUrl,
    fullVideoUrl: fullVideoUrl,
    apiUrl: process.env.NEXT_PUBLIC_API_URL,
  });

  if (!fullVideoUrl) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-900 text-white">
        <div className="text-center">
          <Video className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg font-semibold">Video không có sẵn</p>
          <p className="text-sm text-gray-400 mt-2">Status: {video.status}</p>
          <p className="text-xs text-gray-500 mt-1">videoUrl: {video.videoUrl || 'null'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center bg-black">
      <video
        ref={videoRef}
        controls
        className="w-full h-full"
        src={fullVideoUrl}
        onError={(e) => {
          console.error('❌ Video load error:', e);
          console.error('Failed URL:', fullVideoUrl);
        }}
        onLoadedMetadata={() => {
          console.log('✅ Video loaded successfully');
          console.log('Duration:', videoRef.current?.duration);
        }}
        onLoadStart={() => {
          console.log('🔄 Video loading started...');
        }}
      >
        Trình duyệt không hỗ trợ video.
      </video>
    </div>
  );
}
