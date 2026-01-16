import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

import { EmbeddingService } from '../embedding/embedding.service';
import { VectorService } from '../vector/vector.service';
import { UploadService } from '../upload/upload.service'; // ✅ ADDED

export interface FunctionCallHistory {
  name: string;
  arguments: any;
  result: any;
}

@Injectable()
export class FunctionCallingService {
  private readonly logger = new Logger(FunctionCallingService.name);
  private readonly genAI: GoogleGenerativeAI;
  private readonly model: any;

  constructor(
    private readonly configService: ConfigService,
    private readonly embeddingService: EmbeddingService,
    private readonly vectorService: VectorService,
    private readonly uploadService: UploadService, // ✅ ADDED
  ) {
    const apiKey = this.configService.get<string>('gemini.apiKey');

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY not configured');
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
    });

    this.logger.log('✅ Function Calling Service initialized with Gemini 1.5 Flash');
  }

  // ================== CHAT (existing, keep as is) ==================
  async chat(
    messages: any[],
    videoId?: string,
  ): Promise<{ 
    response: string; 
    functionCalls: any[];
    references?: any[];
  }> {
    try {
      this.logger.log(`Chat request with ${messages.length} messages`);

      const lastMessage = messages[messages.length - 1];
      const question = lastMessage.content;

      const intent = this.detectIntent(question);
      this.logger.log(`Detected intent: ${intent}`);

      let response = '';
      let references: any[] = [];

      switch (intent) {
        case 'search':
          const searchResult = await this.searchTranscript(question, videoId);
          response = searchResult.response;
          references = searchResult.references;
          break;
        case 'quiz':
          response = await this.generateQuiz(videoId);
          break;
        case 'summary':
          response = await this.generateSummary(videoId);
          break;
        default:
          const chatResult = await this.generalChat(question, videoId);
          response = chatResult.response;
          references = chatResult.references;
          break;
      }

      return {
        response,
        functionCalls: [],
        references,
      };
    } catch (error: any) {
      this.logger.error(`Chat error: ${error.message}`);
      throw error;
    }
  }

  // ================== Intent Detection ==================
  private detectIntent(question: string): 'search' | 'quiz' | 'summary' | 'general' {
    const lowerQ = question.toLowerCase();

    if (
      lowerQ.includes('tìm') ||
      lowerQ.includes('tìm kiếm') ||
      lowerQ.includes('ở đâu') ||
      lowerQ.includes('phần nào')
    ) {
      return 'search';
    }

    if (
      lowerQ.includes('câu hỏi') ||
      lowerQ.includes('trắc nghiệm') ||
      lowerQ.includes('quiz') ||
      lowerQ.includes('kiểm tra')
    ) {
      return 'quiz';
    }

    if (
      lowerQ.includes('tóm tắt') ||
      lowerQ.includes('summary') ||
      lowerQ.includes('nội dung chính') ||
      lowerQ.includes('tổng quan')
    ) {
      return 'summary';
    }

    return 'general';
  }

  // ================== SEARCH (upgraded) ==================
  private async searchTranscript(
    question: string,
    videoId?: string,
    limit = 5,
  ): Promise<{ response: string; references: any[] }> {
    try {
      this.logger.log(`Searching transcript: "${question}"`);

      const queryVector = await this.embeddingService.createEmbedding(question);
      const results = await this.vectorService.search(queryVector, videoId, limit);

      if (results.length === 0) {
        return {
          response: 'Không tìm thấy thông tin liên quan trong video.',
          references: [],
        };
      }

      const segments = results
        .map((r: any, idx: number) => {
          const payload = r.payload;
          return `[${idx + 1}] (${this.formatTime(payload.startTime)} - ${this.formatTime(
            payload.endTime,
          )})\n${payload.text}`;
        })
        .join('\n\n');

      const prompt = `
Dựa vào các đoạn transcript sau, hãy trả lời câu hỏi: "${question}"

Transcript:
${segments}

Trả lời (kèm timestamp nếu cần):
`;

      const result = await this.model.generateContent(prompt);
      
      return {
        response: result.response.text(),
        references: results.map((r: any) => ({
          text: r.payload.text,
          startTime: r.payload.startTime,
          endTime: r.payload.endTime,
          score: r.score,
        })),
      };
    } catch (error: any) {
      this.logger.error(`Search error: ${error.message}`);
      return {
        response: `Lỗi tìm kiếm: ${error.message}`,
        references: [],
      };
    }
  }

  // ================== ADVANCED SEARCH (new API) ==================
  async searchTranscriptAdvanced(
    keyword: string,
    videoId?: string,
    limit = 10,
  ): Promise<any[]> {
    try {
      this.logger.log(`Advanced search: "${keyword}" in video ${videoId}`);

      const queryVector = await this.embeddingService.createEmbedding(keyword);
      const results = await this.vectorService.search(queryVector, videoId, limit);

      return results.map((r: any) => ({
        text: r.payload.text,
        startTime: r.payload.startTime,
        endTime: r.payload.endTime,
        score: r.score,
        chunkIndex: r.payload.chunkIndex,
      }));
    } catch (error: any) {
      this.logger.error(`Advanced search error: ${error.message}`);
      throw error;
    }
  }

  // ================== QUIZ (simple, for chat) ==================
  private async generateQuiz(videoId?: string): Promise<string> {
    try {
      this.logger.log('Generating quiz (simple)...');

      const context = await this.getVideoContext(videoId, 20);

      const prompt = `
Dựa vào nội dung sau, hãy tạo 5 câu hỏi trắc nghiệm
(mỗi câu có 4 đáp án A, B, C, D và đáp án đúng):

${context}

Format:
Câu 1: ...
A. ...
B. ...
C. ...
D. ...
Đáp án: ...
`;

      const result = await this.model.generateContent(prompt);
      return result.response.text();
    } catch (error: any) {
      this.logger.error(`Quiz generation error: ${error.message}`);
      return `Lỗi tạo quiz: ${error.message}`;
    }
  }

  // ================== QUIZ ADVANCED (new API) ==================
  async generateQuizAdvanced(
    videoId: string,
    numQuestions: number = 5,
  ): Promise<{
    questions: any[];
    duration: number;
  }> {
    const startTime = Date.now();

    try {
      this.logger.log(`🔄 Generating ${numQuestions} questions for video ${videoId}`);

      // ✅ Step 1: Check if quiz already exists in metadata
      const cachedQuiz = await this.uploadService.getQuiz(videoId);
      
      if (cachedQuiz && cachedQuiz.length === numQuestions) {
        this.logger.log(`✅ Quiz found in metadata (cache hit)`);
        return {
          questions: cachedQuiz,
          duration: Date.now() - startTime,
        };
      }

      this.logger.log(`⚡ Quiz not found or wrong count, generating new one...`);

      // ✅ Step 2: Generate new quiz
      const context = await this.getVideoContext(videoId, 30);

      if (!context || context.length < 100) {
        throw new Error('Insufficient transcript data for quiz generation');
      }

      const prompt = `
Bạn là một giáo viên chuyên nghiệp. Dựa vào transcript video sau, hãy tạo ${numQuestions} câu hỏi trắc nghiệm.

YÊU CẦU:
1. Mỗi câu hỏi có 4 đáp án (A, B, C, D)
2. Chỉ có 1 đáp án đúng
3. Các đáp án sai phải hợp lý (không quá ngớ ngẩn)
4. Kèm giải thích ngắn cho đáp án đúng

FORMAT TRẢ VỀ (JSON):
{
  "questions": [
    {
      "question": "Câu hỏi 1?",
      "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
      "correctAnswer": "B",
      "explanation": "Giải thích tại sao B đúng..."
    }
  ]
}

TRANSCRIPT:
${context}

Hãy trả về JSON hợp lệ theo format trên với đúng ${numQuestions} câu hỏi.`;

      const result = await this.model.generateContent(prompt);
      const responseText = result.response.text();

      // Parse JSON
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Invalid JSON response from LLM');
      }

      const parsed = JSON.parse(jsonMatch[0]);
      const duration = Date.now() - startTime;

      this.logger.log(`✅ Quiz generated in ${duration}ms with ${parsed.questions?.length || 0} questions`);

      // ✅ Step 3: Save to metadata for future use
      await this.uploadService.saveQuiz(videoId, parsed.questions || []);

      return {
        questions: parsed.questions || [],
        duration,
      };
    } catch (error: any) {
      this.logger.error(`❌ Quiz error: ${error.message}`);
      throw error;
    }
  }

  // ================== SUMMARY (simple, for chat) ==================
  private async generateSummary(videoId?: string): Promise<string> {
    try {
      this.logger.log('Generating summary (simple)...');

      const context = await this.getVideoContext(videoId, 30);

      const prompt = `
Hãy tóm tắt nội dung chính của video dựa trên transcript sau:

${context}

Tóm tắt (3-5 điểm chính):
`;

      const result = await this.model.generateContent(prompt);
      return result.response.text();
    } catch (error: any) {
      this.logger.error(`Summary generation error: ${error.message}`);
      return `Lỗi tạo tóm tắt: ${error.message}`;
    }
  }

  // ================== SUMMARY ADVANCED (new API) ==================
  async generateSummaryAdvanced(
    videoId: string,
  ): Promise<{
    summary: string;
    keyPoints: string[];
    duration: number;
  }> {
    const startTime = Date.now();

    try {
      this.logger.log(`🔄 Generating summary for video ${videoId}`);

      // ✅ Step 1: Check if summary already exists in metadata
      const cachedSummary = await this.uploadService.getSummary(videoId);
      
      if (cachedSummary) {
        this.logger.log(`✅ Summary found in metadata (cache hit)`);
        return {
          summary: cachedSummary.text,
          keyPoints: cachedSummary.keyPoints,
          duration: Date.now() - startTime,
        };
      }

      this.logger.log(`⚡ Summary not found, generating new one...`);

      // ✅ Step 2: Generate new summary
      const allChunks = await this.vectorService.scrollAllChunks(videoId);

      if (!allChunks || allChunks.length === 0) {
        throw new Error(`No transcript found for video ${videoId}`);
      }

      this.logger.log(`📦 Retrieved ${allChunks.length} chunks`);

      const sortedChunks = allChunks.sort((a, b) => {
        const startA = a.payload?.startTime || 0;
        const startB = b.payload?.startTime || 0;
        return startA - startB;
      });

      const fullTranscript = sortedChunks
        .map(chunk => chunk.payload?.text || '')
        .join(' ');

      this.logger.log(`📝 Transcript length: ${fullTranscript.length} chars`);

      let summary: string;
      let keyPoints: string[];

      if (fullTranscript.length > 30000) {
        this.logger.log('🔀 Using Map-Reduce for large transcript');
        const result = await this.mapReduceSummarize(sortedChunks);
        summary = result.summary;
        keyPoints = result.keyPoints;
      } else {
        this.logger.log('⚡ Using direct summarization');
        const result = await this.directSummarize(fullTranscript);
        summary = result.summary;
        keyPoints = result.keyPoints;
      }

      const duration = Date.now() - startTime;

      this.logger.log(`✅ Summary generated in ${duration}ms`);

      // ✅ Step 3: Save to metadata for future use
      await this.uploadService.saveSummary(videoId, summary, keyPoints);

      return {
        summary,
        keyPoints,
        duration,
      };
    } catch (error: any) {
      this.logger.error(`❌ Summary error: ${error.message}`);
      throw error;
    }
  }

  // ================== Direct Summarize ==================
  private async directSummarize(transcript: string): Promise<{
    summary: string;
    keyPoints: string[];
  }> {
    const prompt = `
Bạn là một trợ lý học tập thông minh. Hãy tóm tắt nội dung video bài giảng sau đây.

YÊU CẦU:
1. Tóm tắt chính (3-5 câu): tổng quan về nội dung video
2. Các điểm chính (key points): liệt kê 5-7 ý chính được đề cập

FORMAT TRẢ VỀ (JSON):
{
  "summary": "Tóm tắt 3-5 câu...",
  "keyPoints": [
    "Điểm chính 1",
    "Điểm chính 2",
    "..."
  ]
}

TRANSCRIPT:
${transcript}

Hãy trả về JSON hợp lệ theo format trên.`;

    const result = await this.model.generateContent(prompt);
    const responseText = result.response.text();

    // Parse JSON
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from LLM');
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      summary: parsed.summary,
      keyPoints: parsed.keyPoints,
    };
  }

  // ================== Map-Reduce Summarize ==================
  private async mapReduceSummarize(chunks: any[]): Promise<{
    summary: string;
    keyPoints: string[];
  }> {
    this.logger.log('MAP-REDUCE: Splitting into segments');

    // Split into segments (~10k chars each)
    const segments: string[] = [];
    let currentSegment = '';

    for (const chunk of chunks) {
      const text = chunk.payload?.text || '';
      if ((currentSegment + text).length > 10000 && currentSegment.length > 0) {
        segments.push(currentSegment);
        currentSegment = text;
      } else {
        currentSegment += ' ' + text;
      }
    }
    if (currentSegment.length > 0) {
      segments.push(currentSegment);
    }

    this.logger.log(`Created ${segments.length} segments`);

    // MAP: Summarize each segment
    const segmentSummaries = await Promise.all(
      segments.map((segment, idx) => this.summarizeSegment(segment, idx))
    );

    this.logger.log('MAP phase completed');

    // REDUCE: Combine summaries
    const combinedSummaries = segmentSummaries.join('\n\n');

    const reducePrompt = `
Bạn là một trợ lý học tập thông minh. Dưới đây là các tóm tắt từng phần của một video bài giảng. 
Hãy tổng hợp thành tóm tắt chung.

YÊU CẦU:
1. Tóm tắt chính (3-5 câu): tổng quan toàn bộ video
2. Các điểm chính (key points): 5-7 ý chính xuyên suốt video

FORMAT TRẢ VỀ (JSON):
{
  "summary": "Tóm tắt 3-5 câu...",
  "keyPoints": [
    "Điểm chính 1",
    "Điểm chính 2",
    "..."
  ]
}

CÁC TÓM TẮT TỪNG PHẦN:
${combinedSummaries}

Hãy trả về JSON hợp lệ theo format trên.`;

    const result = await this.model.generateContent(reducePrompt);
    const responseText = result.response.text();

    this.logger.log('REDUCE phase completed');

    // Parse JSON
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from LLM in Reduce phase');
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      summary: parsed.summary,
      keyPoints: parsed.keyPoints,
    };
  }

  // ================== Summarize Segment ==================
  private async summarizeSegment(segment: string, index: number): Promise<string> {
    const prompt = `Tóm tắt đoạn sau của video bài giảng thành 2-3 câu chính:

${segment}

Tóm tắt:`;

    const result = await this.model.generateContent(prompt);
    const summary = result.response.text().trim();

    this.logger.log(`Segment ${index + 1} summarized: ${summary.substring(0, 50)}...`);

    return summary;
  }

  // ================== General Chat (upgraded) ==================
  private async generalChat(
    question: string,
    videoId?: string,
  ): Promise<{ response: string; references: any[] }> {
    try {
      const queryVector = await this.embeddingService.createEmbedding(question);
      const results = await this.vectorService.search(queryVector, videoId, 3);

      let context = '';
      let references: any[] = [];

      if (results.length > 0) {
        context = results.map((r: any) => r.payload.text).join('\n');
        references = results.map((r: any) => ({
          text: r.payload.text,
          startTime: r.payload.startTime,
          endTime: r.payload.endTime,
          score: r.score,
        }));
      }

      const prompt = context
        ? `Context từ video:\n${context}\n\nCâu hỏi: ${question}\n\nTrả lời:`
        : `Câu hỏi: ${question}\n\nTrả lời:`;

      const result = await this.model.generateContent(prompt);

      return {
        response: result.response.text(),
        references,
      };
    } catch (error: any) {
      this.logger.error(`General chat error: ${error.message}`);
      return {
        response: `Lỗi: ${error.message}`,
        references: [],
      };
    }
  }

  // ================== Context Helper ==================
  private async getVideoContext(videoId?: string, limit = 10): Promise<string> {
    try {
      const dummyVector = new Array(768).fill(0);
      const results = await this.vectorService.search(dummyVector, videoId, limit);

      return results
        .map((r: any) => {
          const payload = r.payload;
          return `(${this.formatTime(payload.startTime)} - ${this.formatTime(
            payload.endTime,
          )})\n${payload.text}`;
        })
        .join('\n\n');
    } catch (error: any) {
      this.logger.error(`Get context error: ${error.message}`);
      return '';
    }
  }

  // ================== Utils ==================
  private formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
}
