import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';

import { EmbeddingService } from '../embedding/embedding.service';
import { VectorService } from '../vector/vector.service';

export interface Source {
  text: string;
  startTime: number;
  endTime: number;
  score: number;
  videoId: string;
}

export interface QueryResult {
  answer: string;
  sources: Source[];
}

@Injectable()
export class RagService {
  private readonly logger = new Logger(RagService.name);
  private readonly genAI: GoogleGenerativeAI;
  private readonly model: GenerativeModel;

  constructor(
    private readonly embeddingService: EmbeddingService,
    private readonly vectorService: VectorService,
    private readonly configService: ConfigService,
  ) {
    const geminiKey = this.configService.get<string>('gemini.apiKey');

    if (!geminiKey) {
      throw new Error('GEMINI_API_KEY not configured in .env');
    }

    this.genAI = new GoogleGenerativeAI(geminiKey);
    this.model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
    });

    this.logger.log('✅ RAG Service initialized with Gemini 2.5 Flash');
  }

  async query(question: string, videoId?: string): Promise<QueryResult> {
    try {
      this.logger.log(
        `📝 RAG Query: "${question}"${videoId ? ` (videoId: ${videoId})` : ''}`,
      );

      // 1. Create embedding for question
      this.logger.log('Step 1: Creating question embedding...');
      const queryVector = await this.embeddingService.createEmbedding(question);
      this.logger.log(
        `✓ Embedding created (${queryVector.length} dimensions)`,
      );

      // 2. Search vector database
      this.logger.log('Step 2: Searching vector database...');
      const searchResults = await this.vectorService.search(
        queryVector,
        videoId,
        5,
      );

      if (searchResults.length === 0) {
        this.logger.warn('⚠️ No relevant results found');
        return {
          answer: 'Không tìm thấy thông tin liên quan trong video.',
          sources: [],
        };
      }

      this.logger.log(
        `✓ Found ${searchResults.length} relevant segments`,
      );

      // 3. Build context
      this.logger.log('Step 3: Building context from results...');
      const context = searchResults
        .map((r, idx) => {
          const payload = r.payload as {
            text: string;
            startTime: number;
            endTime: number;
          };

          const timeRange = `${this.formatTime(
            payload.startTime,
          )} - ${this.formatTime(payload.endTime)}`;

          return `[Đoạn ${idx + 1}] (${timeRange})\n${payload.text}`;
        })
        .join('\n\n');

      this.logger.log(
        `✓ Context built with ${context.length} characters`,
      );

      // 4. Generate answer with Gemini
      this.logger.log('Step 4: Generating answer with Gemini...');

      const systemPrompt = `Bạn là trợ lý AI hỗ trợ học tập từ video bài giảng.

NHIỆM VỤ:
- Trả lời câu hỏi dựa trên nội dung transcript được cung cấp
- LUÔN trích dẫn timestamp khi trả lời (ví dụ: "Theo nội dung ở 05:30-07:15...")
- Nếu không tìm thấy thông tin, hãy nói rõ "Không tìm thấy thông tin về... trong video"
- Trả lời ngắn gọn, súc tích nhưng đầy đủ
- Trả lời bằng tiếng Việt

QUY TẮC:
- Chỉ sử dụng thông tin từ context được cung cấp
- Không bịa đặt thông tin
- Nếu câu hỏi không liên quan đến nội dung video, hãy thông báo`;

      const userPrompt = `Context từ video:\n\n${context}

---

Câu hỏi: ${question}

Trả lời (nhớ trích dẫn timestamp):`;

      const result = await this.model.generateContent(
        `${userPrompt}\n\nHướng dẫn: ${systemPrompt}`,
      );

      const answer = result.response.text();

      this.logger.log(
        `✓ Answer generated (${answer.length} characters)`,
      );

      const sources: Source[] = searchResults.map((r) => {
        const payload = r.payload as unknown as Source;

        return {
          text: payload.text,
          startTime: payload.startTime,
          endTime: payload.endTime,
          score: r.score || 0,
          videoId: payload.videoId,
        };
      });

      this.logger.log('✅ RAG query completed successfully');

      return {
        answer,
        sources,
      };
    } catch (error: any) {
      this.logger.error(`❌ RAG query error: ${error.message}`);
      this.logger.error(error.stack);
      throw error;
    }
  }

  private formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  }
}
