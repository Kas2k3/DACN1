'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { uploadAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Upload, File, X, CheckCircle, Loader } from 'lucide-react';
import { formatFileSize } from '@/lib/utils';

export function UploadForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Validate file type
      if (!selectedFile.type.startsWith('video/')) {
        alert('Vui lòng chọn file video!');
        return;
      }

      // Validate file size (500MB)
      if (selectedFile.size > 500 * 1024 * 1024) {
        alert('File không được vượt quá 500MB!');
        return;
      }

      setFile(selectedFile);
      
      // Auto-fill title from filename
      if (!title) {
        const nameWithoutExt = selectedFile.name.replace(/\.[^/.]+$/, '');
        setTitle(nameWithoutExt);
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    
    if (droppedFile && droppedFile.type.startsWith('video/')) {
      setFile(droppedFile);
      
      if (!title) {
        const nameWithoutExt = droppedFile.name.replace(/\.[^/.]+$/, '');
        setTitle(nameWithoutExt);
      }
    } else {
      alert('Vui lòng thả file video!');
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const removeFile = () => {
    setFile(null);
  };

  const handleUpload = async () => {
    if (!file || !title.trim()) {
      alert('Vui lòng chọn file và nhập tiêu đề!');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('video', file);
      formData.append('title', title);
      if (description.trim()) {
        formData.append('description', description);
      }

      // Simulate progress (since we don't have real progress from axios)
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 500);

      const response = await uploadAPI.uploadVideo(formData);
      
      clearInterval(progressInterval);
      setProgress(100);
      setUploadSuccess(true);

      // Redirect after 2 seconds
      setTimeout(() => {
        router.push('/videos');
      }, 2000);
    } catch (error: any) {
      console.error('Upload error:', error);
      alert(error.response?.data?.message || 'Upload thất bại! Vui lòng thử lại.');
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="p-6">
        <h2 className="text-2xl font-bold mb-6">Upload Video</h2>

        {/* File Drop Zone */}
        {!file ? (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-500 transition cursor-pointer"
            onClick={() => document.getElementById('file-input')?.click()}
          >
            <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-lg font-medium text-gray-700 mb-2">
              Kéo thả video vào đây hoặc click để chọn
            </p>
            <p className="text-sm text-gray-500">
              Hỗ trợ: MP4, AVI, MOV, MKV (Tối đa 500MB)
            </p>
            <input
              id="file-input"
              type="file"
              accept="video/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        ) : (
          <div className="border border-gray-200 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-3">
              <File className="w-10 h-10 text-blue-600" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 truncate">{file.name}</p>
                <p className="text-sm text-gray-500">{formatFileSize(file.size)}</p>
              </div>
              {!uploading && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={removeFile}
                >
                  <X className="w-5 h-5" />
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Form Fields */}
        <div className="space-y-4 mt-6">
          <div>
            <label className="block text-sm font-medium mb-2">
              Tiêu đề <span className="text-red-500">*</span>
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nhập tiêu đề video"
              disabled={uploading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Mô tả (tùy chọn)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nhập mô tả về video"
              disabled={uploading}
              className="w-full min-h-[100px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Progress Bar */}
        {uploading && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Đang upload...</span>
              <span className="text-sm text-gray-500">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {/* Success Message */}
        {uploadSuccess && (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <div>
              <p className="font-medium text-green-900">Upload thành công!</p>
              <p className="text-sm text-green-700">Đang chuyển hướng...</p>
            </div>
          </div>
        )}

        {/* Upload Button */}
        <div className="mt-6 flex gap-3">
          <Button
            onClick={handleUpload}
            disabled={!file || !title.trim() || uploading || uploadSuccess}
            className="flex-1 gap-2"
          >
            {uploading ? (
              <>
                <Loader className="w-4 h-4 animate-spin" />
                Đang upload...
              </>
            ) : uploadSuccess ? (
              <>
                <CheckCircle className="w-4 h-4" />
                Thành công
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Upload Video
              </>
            )}
          </Button>

          <Button
            variant="outline"
            onClick={() => router.push('/videos')}
            disabled={uploading}
          >
            Hủy
          </Button>
        </div>
      </Card>
    </div>
  );
}
