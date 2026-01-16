'use client';

import { useState, useEffect } from 'react';
import { chatAPI, videoAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader } from 'lucide-react';

interface SummaryPanelProps {
  videoId: string;
}

export function SummaryPanel({ videoId }: SummaryPanelProps) {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkExistingSummary();
  }, [videoId]);

  const checkExistingSummary = async () => {
    try {
      const response = await videoAPI.getSummary(videoId);
      if (response.data.data.exists) {
        setSummary(response.data.data.summary);
      }
    } catch (error) {
      console.error('Failed to check summary:', error);
    }
  };

  const generateSummary = async () => {
    setLoading(true);
    try {
      const response = await chatAPI.generateSummary(videoId);
      setSummary(response.data.data);
    } catch (error) {
      console.error('Failed to generate summary:', error);
      alert('Không thể tạo tóm tắt');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {!summary ? (
        <div className="text-center py-8">
          <Sparkles className="w-12 h-12 mx-auto text-gray-300 mb-3" />
          <p className="text-gray-600 mb-4">Chưa có tóm tắt cho video này</p>
          <Button onClick={generateSummary} disabled={loading} className="gap-2">
            {loading ? (
              <>
                <Loader className="w-4 h-4 animate-spin" />
                Đang tạo...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Tạo tóm tắt
              </>
            )}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold text-lg mb-2">📝 Nội dung chính</h3>
            <p className="text-gray-700 leading-relaxed">{summary.text}</p>
          </div>

          {summary.keyPoints && summary.keyPoints.length > 0 && (
            <div>
              <h3 className="font-semibold text-lg mb-2">✨ Điểm chính</h3>
              <ul className="space-y-2">
                {summary.keyPoints.map((point: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-1">•</span>
                    <span className="text-gray-700">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
