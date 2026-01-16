'use client';

import { VideoInfo } from '@/lib/types';
import { formatDuration, formatDate } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, Calendar, CheckCircle, Loader, XCircle } from 'lucide-react';
import Link from 'next/link';

interface VideoCardProps {
  video: VideoInfo;
}

export function VideoCard({ video }: VideoCardProps) {
  const statusConfig = {
    ready: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Sẵn sàng' },
    processing: { color: 'bg-blue-100 text-blue-800', icon: Loader, label: 'Đang xử lý' },
    error: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Lỗi' },
  };

  const status = statusConfig[video.status];
  const StatusIcon = status.icon;

  return (
    <Link href={`/videos?id=${video.id}`}>
      <Card className="overflow-hidden hover:shadow-lg transition cursor-pointer">
        {/* Thumbnail */}
        <div className="aspect-video bg-gray-900 relative">
          {video.thumbnailUrl ? (
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Video className="w-16 h-16 text-gray-600" />
            </div>
          )}

          {/* Duration Badge */}
          <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded">
            {formatDuration(video.duration)}
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-semibold text-lg line-clamp-2 mb-2">
            {video.title}
          </h3>

          {video.description && (
            <p className="text-sm text-gray-600 line-clamp-2 mb-3">
              {video.description}
            </p>
          )}

          <div className="flex items-center justify-between text-sm text-gray-500">
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span>{formatDate(video.uploadedAt)}</span>
            </div>

            <Badge className={status.color}>
              <StatusIcon className="w-3 h-3 mr-1" />
              {status.label}
            </Badge>
          </div>
        </div>
      </Card>
    </Link>
  );
}
