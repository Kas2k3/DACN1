import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

export interface VideoInfo {
  id: string;
  title: string;
  description: string;
  filename: string;
  duration: number;
  uploadedAt: string;
  status: 'processing' | 'ready' | 'error';
  thumbnailUrl?: string;
  videoUrl: string;
}

@Injectable()
export class VideoService {
  private readonly logger = new Logger(VideoService.name);
  private readonly uploadsDir: string;
  private readonly metadataDir: string;

  constructor(private readonly configService: ConfigService) {
    // this.uploadsDir = path.join(process.cwd(), 'uploads', 'videos');
    this.uploadsDir = path.join(process.cwd(), 'uploads');
    this.metadataDir = path.join(process.cwd(), 'uploads', 'metadata');

    // Ensure directories exist
    if (!fs.existsSync(this.uploadsDir)) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }
    if (!fs.existsSync(this.metadataDir)) {
      fs.mkdirSync(this.metadataDir, { recursive: true });
    }
  }

  /**
   * Get all videos
   */
  async getAllVideos(): Promise<VideoInfo[]> {
    try {
      this.logger.log('Getting all videos...');

      const metadataFiles = fs.readdirSync(this.metadataDir)
        .filter(file => file.endsWith('.json'));

      const videos: VideoInfo[] = [];

      for (const file of metadataFiles) {
        try {
          const filePath = path.join(this.metadataDir, file);
          const content = fs.readFileSync(filePath, 'utf-8');
          const metadata = JSON.parse(content);

          // Check if video file exists
          // const videoPath = path.join(this.uploadsDir, metadata.filename);
          const videoPath = path.join(this.uploadsDir, metadata.id, 'video.mp4');
          const videoExists = fs.existsSync(videoPath);

          videos.push({
            id: metadata.id,
            title: metadata.title,
            description: metadata.description || '',
            filename: metadata.filename,
            duration: metadata.duration || 0,
            uploadedAt: metadata.uploadedAt,
            status: videoExists ? (metadata.status || 'ready') : 'error',
            // videoUrl: `/uploads/videos/${metadata.filename}`,
            videoUrl: `/uploads/${metadata.id}/video.mp4`,
            thumbnailUrl: metadata.thumbnailUrl,
          });
        } catch (error: any) {
          this.logger.error(`Error reading metadata file ${file}: ${error.message}`);
        }
      }

      // Sort by uploadedAt (newest first)
      videos.sort((a, b) => {
        return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
      });

      this.logger.log(`✅ Found ${videos.length} videos`);
      return videos;

    } catch (error: any) {
      this.logger.error(`Error getting videos: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get single video by ID
   */
  async getVideoById(id: string): Promise<VideoInfo> {
    try {
      this.logger.log(`Getting video: ${id}`);

      const metadataPath = path.join(this.metadataDir, `${id}.json`);

      if (!fs.existsSync(metadataPath)) {
        throw new NotFoundException(`Video ${id} not found`);
      }

      const content = fs.readFileSync(metadataPath, 'utf-8');
      const metadata = JSON.parse(content);

      // Check if video file exists
      // const videoPath = path.join(this.uploadsDir, metadata.filename);
      const videoPath = path.join(this.uploadsDir, metadata.id, 'video.mp4');
      const videoExists = fs.existsSync(videoPath);

      return {
        id: metadata.id,
        title: metadata.title,
        description: metadata.description || '',
        filename: metadata.filename,
        duration: metadata.duration || 0,
        uploadedAt: metadata.uploadedAt,
        status: videoExists ? (metadata.status || 'ready') : 'error',
        // videoUrl: `/uploads/videos/${metadata.filename}`,
        videoUrl: `/uploads/${metadata.id}/video.mp4`,
        thumbnailUrl: metadata.thumbnailUrl,
      };

    } catch (error: any) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error getting video ${id}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete video and all related files
   */
  async deleteVideo(id: string): Promise<void> {
    try {
      this.logger.log(`Deleting video: ${id}`);

      // Read metadata first
      const metadataPath = path.join(this.metadataDir, `${id}.json`);

      if (!fs.existsSync(metadataPath)) {
        throw new NotFoundException(`Video ${id} not found`);
      }

      const content = fs.readFileSync(metadataPath, 'utf-8');
      const metadata = JSON.parse(content);

      // Delete video file
      // const videoPath = path.join(this.uploadsDir, metadata.filename);
      const videoPath = path.join(this.uploadsDir, metadata.id, 'video.mp4');
      if (fs.existsSync(videoPath)) {
        fs.unlinkSync(videoPath);
        this.logger.log(`Deleted video file: ${metadata.filename}`);
      }

      // Delete audio file (if exists)
      const audioDir = path.join(process.cwd(), 'uploads', 'audio');
      const audioFilename = metadata.filename.replace(/\.[^.]+$/, '.mp3');
      const audioPath = path.join(audioDir, audioFilename);
      if (fs.existsSync(audioPath)) {
        fs.unlinkSync(audioPath);
        this.logger.log(`Deleted audio file: ${audioFilename}`);
      }

      // Delete metadata file
      fs.unlinkSync(metadataPath);
      this.logger.log(`Deleted metadata file: ${id}.json`);

      // Note: Vector deletion should be handled by VectorModule
      this.logger.log(`✅ Video ${id} deleted successfully`);

    } catch (error: any) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error deleting video ${id}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update video metadata
   */
  async updateVideo(id: string, updates: Partial<VideoInfo>): Promise<VideoInfo> {
    try {
      this.logger.log(`Updating video: ${id}`);

      const metadataPath = path.join(this.metadataDir, `${id}.json`);

      if (!fs.existsSync(metadataPath)) {
        throw new NotFoundException(`Video ${id} not found`);
      }

      const content = fs.readFileSync(metadataPath, 'utf-8');
      const metadata = JSON.parse(content);

      // Update allowed fields
      if (updates.title) metadata.title = updates.title;
      if (updates.description !== undefined) metadata.description = updates.description;
      if (updates.status) metadata.status = updates.status;

      // Save updated metadata
      fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

      this.logger.log(`✅ Video ${id} updated`);

      return this.getVideoById(id);

    } catch (error: any) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error updating video ${id}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get summary for video
   */
  async getSummary(id: string): Promise<{
    text: string;
    keyPoints: string[];
  } | null> {
    try {
      this.logger.log(`Getting summary for video: ${id}`);

      const metadataPath = path.join(this.metadataDir, `${id}.json`);

      if (!fs.existsSync(metadataPath)) {
        return null;
      }

      const content = fs.readFileSync(metadataPath, 'utf-8');
      const metadata = JSON.parse(content);

      return metadata.summary
        ? {
          text: metadata.summary.text,
          keyPoints: metadata.summary.keyPoints,
        }
        : null;
    } catch (error: any) {
      this.logger.error(`Error getting summary for ${id}: ${error.message}`);
      return null;
    }
  }

  /**
   * Get quiz for video
   */
  async getQuiz(id: string): Promise<any[] | null> {
    try {
      this.logger.log(`Getting quiz for video: ${id}`);

      const metadataPath = path.join(this.metadataDir, `${id}.json`);

      if (!fs.existsSync(metadataPath)) {
        return null;
      }

      const content = fs.readFileSync(metadataPath, 'utf-8');
      const metadata = JSON.parse(content);

      return metadata.quiz ? metadata.quiz.questions : null;
    } catch (error: any) {
      this.logger.error(`Error getting quiz for ${id}: ${error.message}`);
      return null;
    }
  }
}
