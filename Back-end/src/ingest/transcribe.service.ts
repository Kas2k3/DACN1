import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import * as fs from 'fs';

export interface TranscriptSegment {
  text: string;
  start: number;
  end: number;
}

@Injectable()
export class TranscribeService {
  private readonly logger = new Logger(TranscribeService.name);
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.configService.get('openai.apiKey'),
    });
  }

  async transcribe(audioPath: string): Promise<TranscriptSegment[]> {
    try {
      this.logger.log(`Transcribing audio: ${audioPath}`);

      const audioFile = fs.createReadStream(audioPath);

      const response = await this.openai.audio.transcriptions.create({
        file: audioFile,
        model: 'whisper-1',
        response_format: 'verbose_json',
        timestamp_granularities: ['segment'],
        language: 'vi', // Vietnamese - có thể để auto detect bằng cách bỏ dòng này
      });

      // Parse segments
      const segments: TranscriptSegment[] =
        response.segments?.map((seg: any) => ({
          text: seg.text.trim(),
          start: seg.start,
          end: seg.end,
        })) || [];

      this.logger.log(`✅ Transcription completed: ${segments.length} segments`);

      return segments;
    } catch (error) {
      this.logger.error(`❌ Transcription error: ${error.message}`, error.stack);
      throw error;
    }
  }
}
