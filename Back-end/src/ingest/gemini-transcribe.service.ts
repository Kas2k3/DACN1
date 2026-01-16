import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import * as fs from 'fs';

export interface TranscriptSegment {
  text: string;
  start: number;
  end: number;
}

@Injectable()
export class GeminiTranscribeService {
  private readonly logger = new Logger(GeminiTranscribeService.name);
  private genAI: GoogleGenerativeAI;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get('gemini.apiKey');
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set in .env');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.logger.log('✅ Gemini AI initialized');
  }

  async transcribe(audioPath: string): Promise<TranscriptSegment[]> {
    try {
      this.logger.log(`🎙️ Transcribing with Gemini: ${audioPath}`);

      const model = this.genAI.getGenerativeModel({
        model: 'gemini-2.5-flash-lite',
      });

      const audioData = fs.readFileSync(audioPath);
      const audioBase64 = audioData.toString('base64');

      const prompt = `
Hãy transcribe (chuyển giọng nói thành chữ) file audio này sang tiếng Việt.

Yêu cầu:
- Chia transcript thành các đoạn nhỏ, mỗi đoạn ~30 giây
- Thêm timestamp ước tính cho mỗi đoạn
- Format: [MM:SS] Nội dung

Ví dụ:
[00:00] Xin chào các bạn, hôm nay chúng ta sẽ học về Machine Learning
[00:30] Machine Learning là một nhánh của trí tuệ nhân tạo
[01:00] Có ba loại Machine Learning chính là...

Hãy transcribe file audio bên dưới:
`;

      const result = await model.generateContent([
        {
          inlineData: {
            mimeType: 'audio/mp3',
            data: audioBase64,
          }
        },
        { text: prompt }
      ]);

      const response = await result.response;
      const text = response.text();

      this.logger.debug(`Gemini response:\n${text.substring(0, 500)}...`);

      const segments = this.parseTranscript(text);

      this.logger.log(`✅ Gemini transcription completed: ${segments.length} segments`);

      return segments;
    } catch (error: any) {
      this.logger.error(`❌ Gemini transcription error: ${error.message}`, error.stack);
      throw error;
    }
  }

  private parseTranscript(text: string): TranscriptSegment[] {
    const segments: TranscriptSegment[] = [];
    const lines = text.split('\n').filter(line => line.trim());

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      const match = line.match(/\[(\d{1,2}):(\d{2})(?::(\d{2}))?\]\s*(.*)/);

      if (match) {
        const hours = match[3] ? parseInt(match[3]) : 0;
        const minutes = parseInt(match[1]);
        const seconds = parseInt(match[2]);

        const startTime = hours * 3600 + minutes * 60 + seconds;

        let endTime = startTime + 30;

        for (let j = i + 1; j < lines.length; j++) {
          const nextMatch = lines[j].match(/\[(\d{1,2}):(\d{2})(?::(\d{2}))?\]/);
          if (nextMatch) {
            const nextHours = nextMatch[3] ? parseInt(nextMatch[3]) : 0;
            const nextMinutes = parseInt(nextMatch[1]);
            const nextSeconds = parseInt(nextMatch[2]);
            endTime = nextHours * 3600 + nextMinutes * 60 + nextSeconds;
            break;
          }
        }

        const textContent = match[4].trim();
        if (textContent) {
          segments.push({
            text: textContent,
            start: startTime,
            end: endTime,
          });
        }
      } else if (line.trim() && segments.length > 0) {
        segments[segments.length - 1].text += ' ' + line.trim();
      }
    }

    if (segments.length === 0) {
      this.logger.warn('⚠️ Could not parse timestamps, creating default segments');
      const words = text.split(/\s+/);
      const wordsPerSegment = 50;

      for (let i = 0; i < words.length; i += wordsPerSegment) {
        const segmentWords = words.slice(i, i + wordsPerSegment);
        const segmentText = segmentWords.join(' ');

        segments.push({
          text: segmentText,
          start: (i / wordsPerSegment) * 30,
          end: ((i / wordsPerSegment) + 1) * 30,
        });
      }
    }

    return segments;
  }
}
