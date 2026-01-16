import {
  Body,
  Controller,
  HttpException,
  HttpStatus,
  Logger,
  Post,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { RagService } from './rag.service';
import { QueryDto } from './dto/query.dto';

@ApiTags('RAG')
@Controller('rag')
export class RagController {
  private readonly logger = new Logger(RagController.name);

  constructor(
    private readonly ragService: RagService,
  ) {}

  @Post('query')
  @ApiOperation({
    summary: 'Query video content with RAG',
    description: `
Hỏi đáp thông minh về nội dung video sử dụng RAG (Retrieval-Augmented Generation).

Workflow:
1. Embed câu hỏi thành vector
2. Tìm kiếm các đoạn transcript liên quan nhất
3. Gửi context + câu hỏi cho LLM
4. Trả về câu trả lời kèm sources (với timestamp)

Features:
- Semantic search (tìm theo nghĩa, không phải từ khóa)
- Trích dẫn timestamp chính xác
- Trả lời bám sát nội dung video
- Hỗ trợ tìm kiếm trong 1 video hoặc toàn bộ
    `,
  })
  @ApiBody({ type: QueryDto })
  @ApiResponse({
    status: 200,
    description: 'Query thành công',
    schema: {
      example: {
        statusCode: 200,
        data: {
          answer:
            'Theo nội dung ở 00:30-02:15, video giới thiệu về Machine Learning là một nhánh của AI cho phép máy tính học từ dữ liệu mà không cần lập trình tường minh...',
          sources: [
            {
              text: 'Machine Learning là một nhánh của AI...',
              startTime: 30.5,
              endTime: 135.2,
              score: 0.85,
              videoId: 'bb3a972c-c186-40a7-b5d1-cc1d82a35937',
            },
            {
              text: 'Có 3 loại chính của ML: Supervised...',
              startTime: 140.0,
              endTime: 210.5,
              score: 0.78,
              videoId: 'bb3a972c-c186-40a7-b5d1-cc1d82a35937',
            },
          ],
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal Server Error',
  })
  async query(
    @Body() queryDto: QueryDto,
  ): Promise<{
    statusCode: HttpStatus;
    data: import('./rag.service').QueryResult;
  }> {
    try {
      this.logger.log(`Received query: "${queryDto.question}"`);

      const result = await this.ragService.query(
        queryDto.question,
        queryDto.videoId,
      );

      return {
        statusCode: HttpStatus.OK,
        data: result,
      };
    } catch (error: any) {
      this.logger.error(`Query failed: ${error.message}`);
      this.logger.error(error.stack);

      throw new HttpException(
        {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: error.message || 'RAG query failed',
          error: 'Internal Server Error',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
