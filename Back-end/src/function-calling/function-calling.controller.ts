import {
  Body,
  Controller,
  HttpStatus,
  Post,
  Get,
  Param,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiParam,
} from '@nestjs/swagger';

import { FunctionCallingService } from './function-calling.service';
import { ChatRequestDto } from './dto/chat.dto';
import { GenerateSummaryDto, GenerateQuizDto } from './dto/function.dto';

@ApiTags('Chat & Functions')
@Controller('chat')
export class FunctionCallingController {
  constructor(
    private readonly functionCallingService: FunctionCallingService,
  ) {}

  // ================== CHAT ENDPOINT ==================
  @Post()
  @ApiOperation({ summary: 'Chat with function calling' })
  @ApiResponse({
    status: 200,
    description: 'Chat response',
  })
  async chat(
    @Body() chatRequest: ChatRequestDto,
  ): Promise<{
    statusCode: HttpStatus;
    data?: {
      message: string;
      functionCalls: any[];
      references?: any[];
    };
    message?: string;
  }> {
    try {
      const result = await this.functionCallingService.chat(
        chatRequest.messages,
        chatRequest.videoId,
      );

      return {
        statusCode: HttpStatus.OK,
        data: {
          message: result.response,
          functionCalls: result.functionCalls || [],
          references: result.references || [],
        },
      };
    } catch (error: any) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message,
      };
    }
  }

  // ================== SUMMARY ENDPOINT ==================
  @Post('summary')
  @ApiOperation({ summary: 'Generate video summary' })
  @ApiResponse({
    status: 200,
    description: 'Video summary generated',
    schema: {
      example: {
        statusCode: 200,
        data: {
          summary: 'Video này giới thiệu về...',
          keyPoints: [
            'Điểm chính 1',
            'Điểm chính 2',
          ],
          duration: 2345,
        },
      },
    },
  })
  async generateSummary(
    @Body() dto: GenerateSummaryDto,
  ): Promise<{
    statusCode: HttpStatus;
    data?: {
      summary: string;
      keyPoints: string[];
      duration: number;
    };
    message?: string;
  }> {
    try {
      const result = await this.functionCallingService.generateSummaryAdvanced(
        dto.videoId,
      );

      return {
        statusCode: HttpStatus.OK,
        data: result,
      };
    } catch (error: any) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message,
      };
    }
  }

  // ================== QUIZ ENDPOINT ==================
  @Post('quiz')
  @ApiOperation({ summary: 'Generate quiz from video' })
  @ApiResponse({
    status: 200,
    description: 'Quiz generated',
    schema: {
      example: {
        statusCode: 200,
        data: {
          questions: [
            {
              question: 'Câu hỏi 1?',
              options: ['A', 'B', 'C', 'D'],
              correctAnswer: 'B',
              explanation: 'Giải thích...',
            },
          ],
          duration: 3456,
        },
      },
    },
  })
  async generateQuiz(
    @Body() dto: GenerateQuizDto,
  ): Promise<{
    statusCode: HttpStatus;
    data?: {
      questions: any[];
      duration: number;
    };
    message?: string;
  }> {
    try {
      const result = await this.functionCallingService.generateQuizAdvanced(
        dto.videoId,
        dto.numQuestions || 5,
      );

      return {
        statusCode: HttpStatus.OK,
        data: result,
      };
    } catch (error: any) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message,
      };
    }
  }

  // ================== SEARCH ENDPOINT (OPTIONAL) ==================
  @Get('search/:videoId')
  @ApiOperation({ summary: 'Search transcript by keyword' })
  @ApiParam({ name: 'videoId', description: 'Video ID' })
  @ApiResponse({
    status: 200,
    description: 'Search results',
  })
  async searchTranscript(
    @Param('videoId') videoId: string,
    @Body('keyword') keyword: string,
  ): Promise<{
    statusCode: HttpStatus;
    data?: any[];
    message?: string;
  }> {
    try {
      const results = await this.functionCallingService.searchTranscriptAdvanced(
        keyword,
        videoId,
      );

      return {
        statusCode: HttpStatus.OK,
        data: results,
      };
    } catch (error: any) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error.message,
      };
    }
  }
}
