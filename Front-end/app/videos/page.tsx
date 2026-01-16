'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { VideoList } from '@/components/video/VideoList';
import { VideoPlayer } from '@/components/video/VideoPlayer';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { SummaryPanel } from '@/components/summary/SummaryPanel';
import { QuizPanel } from '@/components/quiz/QuizPanel';
import { videoAPI } from '@/lib/api';
import { VideoInfo } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sparkles, FileQuestion } from 'lucide-react';

export default function VideosPage() {
  const searchParams = useSearchParams();
  const [videos, setVideos] = useState<VideoInfo[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<VideoInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadVideos();
  }, []);

  useEffect(() => {
    const videoId = searchParams.get('id');
    if (videoId && videos.length > 0) {
      const video = videos.find((v) => v.id === videoId);
      if (video) setSelectedVideo(video);
    }
  }, [searchParams, videos]);

  const loadVideos = async () => {
    try {
      setLoading(true);
      const response = await videoAPI.getAll();
      const videoList = response.data.data || [];
      setVideos(videoList);

      if (videoList.length > 0 && !selectedVideo) {
        setSelectedVideo(videoList[0]);
      }
    } catch (error) {
      console.error('Failed to load videos:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <Header />

      {/* Main Layout: 3 Columns */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT: Sidebar - Video List */}
        <aside className="w-64 bg-white border-r overflow-y-auto flex-shrink-0">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-lg">Danh sách Video</h2>
            <p className="text-sm text-gray-500">{videos.length} video</p>
          </div>
          <VideoList
            videos={videos}
            selectedVideo={selectedVideo}
            onSelect={setSelectedVideo}
            loading={loading}
          />
        </aside>

        {/* CENTER: Video Player + Summary/Quiz */}
        <main className="flex-1 overflow-y-auto bg-white">
          {selectedVideo ? (
            <div>
              {/* Video Player */}
              <div className="w-full bg-black" style={{ aspectRatio: '16/9' }}>
                <VideoPlayer video={selectedVideo} />
              </div>

              {/* Video Info */}
              <div className="px-6 py-4 border-b">
                <h1 className="text-xl font-bold text-gray-900 mb-1">
                  {selectedVideo.title}
                </h1>
                {selectedVideo.description && (
                  <p className="text-sm text-gray-600">
                    {selectedVideo.description}
                  </p>
                )}
              </div>

              {/* Summary & Quiz Tabs */}
              <div className="px-6 py-4">
                <Tabs defaultValue="summary" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="summary" className="gap-2">
                      <Sparkles className="w-4 h-4" />
                      Tóm tắt
                    </TabsTrigger>
                    <TabsTrigger value="quiz" className="gap-2">
                      <FileQuestion className="w-4 h-4" />
                      Quiz
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="summary" className="mt-4">
                    <SummaryPanel videoId={selectedVideo.id} />
                  </TabsContent>

                  <TabsContent value="quiz" className="mt-4">
                    <QuizPanel videoId={selectedVideo.id} />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-400">Chọn video để bắt đầu</p>
            </div>
          )}
        </main>

        {/* RIGHT: Chat Interface */}
        <aside className="w-96 bg-white border-l flex-shrink-0">
          {selectedVideo ? (
            <ChatInterface videoId={selectedVideo.id} />
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-400 text-sm">Chọn video để chat</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
