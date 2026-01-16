import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  Body,
  BadRequestException,
  HttpStatus,
  Delete,
  Param,
  Get,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';
import { UploadService } from './upload.service';
import { IngestService } from '../ingest/ingest.service';
import { UploadVideoDto } from './dto/upload-video.dto';

@ApiTags('Upload')
@Controller('api/upload')
export class UploadController {
  constructor(
    private uploadService: UploadService,
    private ingestService: IngestService,
  ) { }

  @Post('video')
  @UseInterceptors(FileInterceptor('video'))
  @ApiOperation({
    summary: 'Upload video bài giảng',
    description: `
Upload video bài giảng để hệ thống xử lý tự động:

**Quy trình xử lý:**
1. ✅ Tách audio từ video (FFmpeg)
2. ✅ Chuyển giọng nói thành văn bản (Whisper API)
3. ✅ Chia transcript thành chunks
4. ✅ Tạo embeddings (text-embedding-3-large)
5. ✅ Lưu vào vector database (Qdrant)

**Yêu cầu:**
- File video: MP4, AVI, MOV, MKV, ...
- Kích thước tối đa: 500MB
- Có âm thanh rõ ràng để transcribe

**Lưu ý:** 
- Quá trình xử lý diễn ra async
- Bạn sẽ nhận được \`videoId\` ngay lập tức
- Sử dụng endpoint \`/api/upload/video/:videoId/status\` để kiểm tra tiến độ
    `,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Video file và metadata',
    type: 'multipart/form-data',
    schema: {
      type: 'object',
      required: ['video', 'title'],
      properties: {
        video: {
          type: 'string',
          format: 'binary',
          description: '📹 File video bài giảng',
        },
        title: {
          type: 'string',
          description: '📝 Tiêu đề video',
          example: 'Bài 1: Giới thiệu về Machine Learning',
        },
        description: {
          type: 'string',
          description: '📄 Mô tả chi tiết về nội dung (optional)',
          example: 'Video giới thiệu các khái niệm cơ bản về Machine Learning: Supervised Learning, Unsupervised Learning, và Reinforcement Learning',
        },
        category: {
          type: 'string',
          description: '🏷️ Danh mục/môn học (optional)',
          example: 'Machine Learning',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: '✅ Upload thành công, video đang được xử lý',
    schema: {
      type: 'object',
      properties: {
        statusCode: {
          type: 'number',
          example: 200,
        },
        message: {
          type: 'string',
          example: 'Video uploaded successfully and is being processed',
        },
        data: {
          type: 'object',
          properties: {
            videoId: {
              type: 'string',
              example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
              description: 'ID duy nhất của video - sử dụng ID này cho các API khác',
            },
            title: {
              type: 'string',
              example: 'Bài 1: Giới thiệu về Machine Learning',
            },
            duration: {
              type: 'number',
              example: 1234.56,
              description: 'Độ dài video (giây)',
            },
            size: {
              type: 'number',
              example: 45678900,
              description: 'Kích thước file (bytes)',
            },
            status: {
              type: 'string',
              example: 'processing',
              enum: ['processing', 'ready', 'error'],
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: '❌ Lỗi: File không hợp lệ, quá lớn, hoặc không phải video',
    schema: {
      example: {
        statusCode: 400,
        message: 'Only video files are allowed',
        error: 'Bad Request',
      },
    },
  })
  @ApiResponse({
    status: 413,
    description: '❌ File quá lớn (> 500MB)',
  })
  async uploadVideo(
    @UploadedFile() file: Express.Multer.File,
    @Body() uploadDto: UploadVideoDto,
  ) {
    // Validate file
    if (!file) {
      throw new BadRequestException('No video file uploaded');
    }

    // Validate file type
    if (!file.mimetype.startsWith('video/')) {
      throw new BadRequestException('Only video files are allowed');
    }

    // Validate file size (500MB)
    if (file.size > 500 * 1024 * 1024) {
      throw new BadRequestException('File size must not exceed 500MB');
    }

    try {
      // Process video
      const result = await this.uploadService.processVideo(file);

      // ✅ Save metadata immediately after processing
      await this.uploadService.saveMetadata(
        result.videoId,
        uploadDto.title,
        uploadDto.description,
        undefined, // category (if you add this field to DTO later)
        result.duration,
        result.size,
      );

      // Trigger ingest pipeline (async)
      this.ingestService
        .processVideo(
          result.videoId,
          result.audioPath,
          uploadDto.title,
          uploadDto.description,
        )
        .then(() => {
          // ✅ Update status to 'ready' when ingest completes
          this.uploadService.updateMetadataStatus(result.videoId, 'ready');
          console.log(`✅ Video ${result.videoId} processed successfully`);
        })
        .catch((error) => {
          // ✅ Update status to 'error' if ingest fails
          this.uploadService.updateMetadataStatus(result.videoId, 'error');
          console.error(`❌ Ingest error for video ${result.videoId}:`, error);
        });

      return {
        statusCode: HttpStatus.OK,
        message: 'Video uploaded successfully and is being processed',
        data: {
          videoId: result.videoId,
          title: uploadDto.title,
          duration: result.duration,
          size: result.size,
          status: 'processing',
        },
      };
    } catch (error: any) {
      throw new BadRequestException(`Upload failed: ${error.message}`);
    }
  }

  @Get('video/:videoId/status')
  @ApiOperation({
    summary: 'Kiểm tra trạng thái video',
    description: `
Kiểm tra xem video đã được xử lý xong chưa.

**Các trạng thái:**
- \`ready\`: Video đã xử lý xong, có thể query
- \`not_found\`: Video không tồn tại
- \`processing\`: Đang xử lý (chờ thêm)

**Cách sử dụng:**
Sau khi upload, đợi 1-2 phút rồi gọi endpoint này để kiểm tra.
    `,
  })
  @ApiParam({
    name: 'videoId',
    description: 'ID của video (nhận được từ response upload)',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @ApiResponse({
    status: 200,
    description: 'Trạng thái video',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 200 },
        data: {
          type: 'object',
          properties: {
            videoId: {
              type: 'string',
              example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
            },
            exists: { type: 'boolean', example: true },
            status: {
              type: 'string',
              example: 'ready',
              enum: ['ready', 'not_found', 'processing'],
            },
          },
        },
      },
    },
  })
  async getVideoStatus(@Param('videoId') videoId: string) {
    const exists = this.uploadService.videoExists(videoId);

    return {
      statusCode: HttpStatus.OK,
      data: {
        videoId,
        exists,
        status: exists ? 'ready' : 'not_found',
      },
    };
  }

  @Delete('video/:videoId')
  @ApiOperation({
    summary: 'Xóa video và dữ liệu liên quan',
    description: `
Xóa hoàn toàn video và tất cả dữ liệu liên quan:
- File video gốc
- File audio
- Transcript
- Embeddings trong vector database

**Lưu ý:** Hành động này không thể hoàn tác!
    `,
  })
  @ApiParam({
    name: 'videoId',
    description: 'ID của video cần xóa',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @ApiResponse({
    status: 200,
    description: '✅ Xóa thành công',
    schema: {
      example: {
        statusCode: 200,
        message: 'Video deleted successfully',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: '❌ Lỗi khi xóa video',
  })
  @ApiResponse({
    status: 404,
    description: '❌ Video không tồn tại',
  })
  async deleteVideo(@Param('videoId') videoId: string) {
    try {
      await this.uploadService.deleteVideo(videoId);

      return {
        statusCode: HttpStatus.OK,
        message: 'Video deleted successfully',
      };
    } catch (error: any) {
      throw new BadRequestException(`Delete failed: ${error.message}`);
    }
  }
}
