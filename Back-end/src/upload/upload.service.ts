import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import * as path from 'path';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

export interface VideoProcessResult {
  videoId: string;
  videoPath: string;
  audioPath: string;
  duration: number;
  size: number;
}

// ✅ Metadata interface
export interface VideoMetadata {
  id: string;
  title: string;
  description?: string;
  category?: string;
  filename: string;
  duration: number;
  size: number;
  uploadedAt: string;
  status: 'processing' | 'ready' | 'error';
  summary?: {
    text: string;
    keyPoints: string[];
    generatedAt: string;
  };
  quiz?: {
    questions: any[];
    generatedAt: string;
  };
}

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly uploadDir: string;
  private readonly metadataDir: string;

  constructor(private configService: ConfigService) {
    this.uploadDir = this.configService.get<string>('upload.dir') || './uploads';
    this.metadataDir = path.join(this.uploadDir, 'metadata');
    this.ensureUploadDirectory();
  }

  private ensureUploadDirectory() {
    // Ensure main upload dir
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
      this.logger.log(`Created upload directory: ${this.uploadDir}`);
    }

    // Ensure metadata dir
    if (!fs.existsSync(this.metadataDir)) {
      fs.mkdirSync(this.metadataDir, { recursive: true });
      this.logger.log(`Created metadata directory: ${this.metadataDir}`);
    }
  }

  /**
   * Save metadata
   */
  async saveMetadata(
    videoId: string,
    title: string,
    description?: string,
    category?: string,
    duration?: number,
    size?: number,
  ): Promise<void> {
    const metadata: VideoMetadata = {
      id: videoId,
      title,
      description,
      category,
      filename: `${videoId}/video.mp4`,
      duration: duration || 0,
      size: size || 0,
      uploadedAt: new Date().toISOString(),
      status: 'processing',
    };

    const metadataPath = path.join(this.metadataDir, `${videoId}.json`);
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

    this.logger.log(`✅ Metadata saved: ${metadataPath}`);
  }

  /**
   * Update metadata status
   */
  async updateMetadataStatus(
    videoId: string,
    status: 'processing' | 'ready' | 'error',
  ): Promise<void> {
    try {
      const metadataPath = path.join(this.metadataDir, `${videoId}.json`);

      if (!fs.existsSync(metadataPath)) {
        this.logger.warn(`Metadata not found for video: ${videoId}`);
        return;
      }

      const content = fs.readFileSync(metadataPath, 'utf-8');
      const metadata = JSON.parse(content);

      metadata.status = status;

      fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

      this.logger.log(`✅ Updated status for ${videoId}: ${status}`);
    } catch (error: any) {
      this.logger.error(`Error updating metadata: ${error.message}`);
    }
  }

  async processVideo(file: Express.Multer.File): Promise<VideoProcessResult> {
    const videoId = uuidv4();
    this.logger.log(`Processing video: ${videoId}`);

    try {
      const videoDir = path.join(this.uploadDir, videoId);
      fs.mkdirSync(videoDir, { recursive: true });

      const videoPath = path.join(videoDir, 'video.mp4');
      const audioPath = path.join(videoDir, 'audio.mp3');

      // Save video
      fs.writeFileSync(videoPath, file.buffer);
      this.logger.log(`Video saved: ${videoPath}`);

      // Get metadata
      const metadata = await this.getVideoMetadata(videoPath);

      // Extract audio
      await this.extractAudio(videoPath, audioPath);
      this.logger.log(`Audio extracted: ${audioPath}`);

      return {
        videoId,
        videoPath,
        audioPath,
        duration: metadata.duration,
        size: file.size,
      };
    } catch (error) {
      this.logger.error(`Error processing video: ${error.message}`, error.stack);
      throw error;
    }
  }

  private getVideoMetadata(videoPath: string): Promise<{ duration: number }> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(err);
        } else {
          resolve({
            duration: metadata.format.duration || 0,
          });
        }
      });
    });
  }

  private extractAudio(videoPath: string, audioPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .output(audioPath)
        .audioCodec('libmp3lame')
        .audioBitrate('128k')
        .audioChannels(1)
        .audioFrequency(16000)
        .on('start', (cmd) => {
          this.logger.debug(`FFmpeg command: ${cmd}`);
        })
        .on('progress', (progress) => {
          if (progress.percent) {
            this.logger.debug(`Processing: ${progress.percent.toFixed(2)}% done`);
          }
        })
        .on('end', () => {
          this.logger.log('Audio extraction completed');
          resolve();
        })
        .on('error', (err) => {
          this.logger.error(`FFmpeg error: ${err.message}`);
          reject(err);
        })
        .run();
    });
  }

  async deleteVideo(videoId: string): Promise<void> {
    // Delete video directory
    const videoDir = path.join(this.uploadDir, videoId);
    if (fs.existsSync(videoDir)) {
      fs.rmSync(videoDir, { recursive: true, force: true });
      this.logger.log(`Deleted video directory: ${videoId}`);
    }

    // Delete metadata
    const metadataPath = path.join(this.metadataDir, `${videoId}.json`);
    if (fs.existsSync(metadataPath)) {
      fs.unlinkSync(metadataPath);
      this.logger.log(`Deleted metadata: ${videoId}.json`);
    }
  }

  getVideoPath(videoId: string): string {
    return path.join(this.uploadDir, videoId, 'video.mp4');
  }

  getAudioPath(videoId: string): string {
    return path.join(this.uploadDir, videoId, 'audio.mp3');
  }

  videoExists(videoId: string): boolean {
    const videoPath = this.getVideoPath(videoId);
    return fs.existsSync(videoPath);
  }

  /**
   * Save summary to metadata
   */
  async saveSummary(
    videoId: string,
    summary: string,
    keyPoints: string[],
  ): Promise<void> {
    try {
      const metadataPath = path.join(this.metadataDir, `${videoId}.json`);

      if (!fs.existsSync(metadataPath)) {
        this.logger.warn(`Metadata not found for video: ${videoId}`);
        return;
      }

      const content = fs.readFileSync(metadataPath, 'utf-8');
      const metadata = JSON.parse(content);

      // Add summary
      metadata.summary = {
        text: summary,
        keyPoints,
        generatedAt: new Date().toISOString(),
      };

      fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

      this.logger.log(`✅ Summary saved for video ${videoId}`);
    } catch (error: any) {
      this.logger.error(`Error saving summary: ${error.message}`);
    }
  }

  /**
   * Save quiz to metadata
   */
  async saveQuiz(
    videoId: string,
    questions: any[],
  ): Promise<void> {
    try {
      const metadataPath = path.join(this.metadataDir, `${videoId}.json`);

      if (!fs.existsSync(metadataPath)) {
        this.logger.warn(`Metadata not found for video: ${videoId}`);
        return;
      }

      const content = fs.readFileSync(metadataPath, 'utf-8');
      const metadata = JSON.parse(content);

      // Add quiz
      metadata.quiz = {
        questions,
        generatedAt: new Date().toISOString(),
      };

      fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

      this.logger.log(`✅ Quiz saved for video ${videoId}`);
    } catch (error: any) {
      this.logger.error(`Error saving quiz: ${error.message}`);
    }
  }

  /**
   * Get summary from metadata
   */
  async getSummary(videoId: string): Promise<{
    text: string;
    keyPoints: string[];
  } | null> {
    try {
      const metadataPath = path.join(this.metadataDir, `${videoId}.json`);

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
      this.logger.error(`Error getting summary: ${error.message}`);
      return null;
    }
  }

  /**
   * Get quiz from metadata
   */
  async getQuiz(videoId: string): Promise<any[] | null> {
    try {
      const metadataPath = path.join(this.metadataDir, `${videoId}.json`);

      if (!fs.existsSync(metadataPath)) {
        return null;
      }

      const content = fs.readFileSync(metadataPath, 'utf-8');
      const metadata = JSON.parse(content);

      return metadata.quiz ? metadata.quiz.questions : null;
    } catch (error: any) {
      this.logger.error(`Error getting quiz: ${error.message}`);
      return null;
    }
  }
}
