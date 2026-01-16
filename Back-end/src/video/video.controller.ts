import {
  Controller,
  Get,
  Delete,
  Param,
  HttpStatus,
  Patch,
  Body,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { VideoService, VideoInfo } from './video.service';

@ApiTags('Videos')
@Controller('videos')
export class VideoController {
  constructor(private readonly videoService: VideoService) {}

  // ================== GET ALL VIDEOS ==================
  @Get()
  @ApiOperation({ 
    summary: 'Get all videos',
    description: 'Retrieve list of all uploaded videos with metadata',
  })
  @ApiResponse({
    status: 200,
    description: 'List of videos',
    schema: {
      example: {
        statusCode: 200,
        data: [
          {
            id: 'bb3a972c-c186-40a7-b5d1-cc1d82a35937',
            title: 'Introduction to RAG',
            description: 'Learn about Retrieval-Augmented Generation',
            filename: 'video-1234.mp4',
            duration: 3600,
            uploadedAt: '2024-01-15T10:30:00.000Z',
            status: 'ready',
            videoUrl: '/uploads/videos/video-1234.mp4',
          },
        ],
        total: 1,
      },
    },
  })
  async getAllVideos(): Promise<{
    statusCode: HttpStatus;
    data?: VideoInfo[];
    total?: number;
    message?: string;
  }> {
    try {
      const videos = await this.videoService.getAllVideos();

      return {
        statusCode: HttpStatus.OK,
        data: videos,
        total: videos.length,
      };
    } catch (error: any) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message,
      };
    }
  }

  // ================== GET VIDEO BY ID ==================
  @Get(':id')
  @ApiOperation({ 
    summary: 'Get video by ID',
    description: 'Retrieve single video metadata by ID',
  })
  @ApiParam({ 
    name: 'id', 
    description: 'Video ID (UUID)',
    example: 'bb3a972c-c186-40a7-b5d1-cc1d82a35937',
  })
  @ApiResponse({
    status: 200,
    description: 'Video details',
  })
  @ApiResponse({
    status: 404,
    description: 'Video not found',
  })
  async getVideoById(
    @Param('id') id: string,
  ): Promise<{
    statusCode: HttpStatus;
    data?: VideoInfo;
    message?: string;
  }> {
    try {
      const video = await this.videoService.getVideoById(id);

      return {
        statusCode: HttpStatus.OK,
        data: video,
      };
    } catch (error: any) {
      const statusCode = error.status || HttpStatus.INTERNAL_SERVER_ERROR;
      
      return {
        statusCode,
        message: error.message,
      };
    }
  }

  // ✅ ================== GET VIDEO SUMMARY ==================
  @Get(':id/summary')
  @ApiOperation({ 
    summary: 'Get video summary',
    description: 'Retrieve summary if it exists (does not generate new one)',
  })
  @ApiParam({ 
    name: 'id', 
    description: 'Video ID (UUID)',
  })
  @ApiResponse({
    status: 200,
    description: 'Summary data',
    schema: {
      example: {
        statusCode: 200,
        data: {
          exists: true,
          summary: {
            text: "Video này giới thiệu về RAG...",
            keyPoints: [
              "RAG kết hợp retrieval và generation",
              "Sử dụng vector database",
            ],
          },
        },
      },
    },
  })
  async getVideoSummary(
    @Param('id') id: string,
  ): Promise<{
    statusCode: HttpStatus;
    data?: {
      exists: boolean;
      summary?: {
        text: string;
        keyPoints: string[];
      };
    };
    message?: string;
  }> {
    try {
      const summary = await this.videoService.getSummary(id);

      return {
        statusCode: HttpStatus.OK,
        data: {
          exists: summary !== null,
          summary: summary || undefined,
        },
      };
    } catch (error: any) {
      const statusCode = error.status || HttpStatus.INTERNAL_SERVER_ERROR;
      
      return {
        statusCode,
        message: error.message,
      };
    }
  }

  // ✅ ================== GET VIDEO QUIZ ==================
  @Get(':id/quiz')
  @ApiOperation({ 
    summary: 'Get video quiz',
    description: 'Retrieve quiz if it exists (does not generate new one)',
  })
  @ApiParam({ 
    name: 'id', 
    description: 'Video ID (UUID)',
  })
  @ApiResponse({
    status: 200,
    description: 'Quiz data',
    schema: {
      example: {
        statusCode: 200,
        data: {
          exists: true,
          questions: [
            {
              question: "RAG là viết tắt của gì?",
              options: ["A", "B", "C", "D"],
              correctAnswer: "A",
              explanation: "...",
            },
          ],
        },
      },
    },
  })
  async getVideoQuiz(
    @Param('id') id: string,
  ): Promise<{
    statusCode: HttpStatus;
    data?: {
      exists: boolean;
      questions?: any[];
    };
    message?: string;
  }> {
    try {
      const questions = await this.videoService.getQuiz(id);

      return {
        statusCode: HttpStatus.OK,
        data: {
          exists: questions !== null,
          questions: questions || undefined,
        },
      };
    } catch (error: any) {
      const statusCode = error.status || HttpStatus.INTERNAL_SERVER_ERROR;
      
      return {
        statusCode,
        message: error.message,
      };
    }
  }

  // ================== DELETE VIDEO ==================
  @Delete(':id')
  @ApiOperation({ 
    summary: 'Delete video',
    description: 'Delete video and all related files (video, audio, metadata)',
  })
  @ApiParam({ 
    name: 'id', 
    description: 'Video ID (UUID)',
  })
  @ApiResponse({
    status: 200,
    description: 'Video deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Video not found',
  })
  async deleteVideo(
    @Param('id') id: string,
  ): Promise<{
    statusCode: HttpStatus;
    message: string;
  }> {
    try {
      await this.videoService.deleteVideo(id);

      return {
        statusCode: HttpStatus.OK,
        message: `Video ${id} deleted successfully`,
      };
    } catch (error: any) {
      const statusCode = error.status || HttpStatus.INTERNAL_SERVER_ERROR;
      
      return {
        statusCode,
        message: error.message,
      };
    }
  }

  // ================== UPDATE VIDEO (OPTIONAL) ==================
  @Patch(':id')
  @ApiOperation({ 
    summary: 'Update video metadata',
    description: 'Update video title, description, or status',
  })
  @ApiParam({ 
    name: 'id', 
    description: 'Video ID (UUID)',
  })
  @ApiResponse({
    status: 200,
    description: 'Video updated successfully',
  })
  async updateVideo(
    @Param('id') id: string,
    @Body() updates: Partial<VideoInfo>,
  ): Promise<{
    statusCode: HttpStatus;
    data?: VideoInfo;
    message?: string;
  }> {
    try {
      const video = await this.videoService.updateVideo(id, updates);

      return {
        statusCode: HttpStatus.OK,
        data: video,
      };
    } catch (error: any) {
      const statusCode = error.status || HttpStatus.INTERNAL_SERVER_ERROR;
      
      return {
        statusCode,
        message: error.message,
      };
    }
  }
}
