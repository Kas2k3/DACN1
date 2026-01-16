import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TranscriptSegment } from './transcribe.service';

export interface Chunk {
  text: string;
  startTime: number;
  endTime: number;
  segmentIndices: number[];
}

@Injectable()
export class ChunkService {
  private readonly maxTokens: number;
  private readonly overlap: number;

  constructor(private configService: ConfigService) {
    this.maxTokens = this.configService.get<number>('chunk.size') || 400;
    this.overlap = this.configService.get<number>('chunk.overlap') || 50;
  }

  chunkTranscript(segments: TranscriptSegment[]): Chunk[] {
    const chunks: Chunk[] = [];
    let currentChunk: Chunk = {
      text: '',
      startTime: 0,
      endTime: 0,
      segmentIndices: [],
    };

    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      const segmentTokens = this.estimateTokens(segment.text);
      const currentTokens = this.estimateTokens(currentChunk.text);

      if (currentTokens + segmentTokens > this.maxTokens && currentChunk.text) {
        // Lưu chunk hiện tại
        chunks.push({ ...currentChunk });

        // Overlap: giữ lại segment cuối của chunk trước
        const overlapSegments = currentChunk.segmentIndices.slice(-1);
        const overlapText = overlapSegments
          .map((idx) => segments[idx].text)
          .join(' ');

        currentChunk = {
          text: overlapText + ' ' + segment.text,
          startTime: segments[overlapSegments[0]]?.start || segment.start,
          endTime: segment.end,
          segmentIndices: [...overlapSegments, i],
        };
      } else {
        // Thêm segment vào chunk hiện tại
        if (!currentChunk.text) {
          currentChunk.startTime = segment.start;
          currentChunk.text = segment.text;
        } else {
          currentChunk.text += ' ' + segment.text;
        }
        currentChunk.endTime = segment.end;
        currentChunk.segmentIndices.push(i);
      }
    }

    // Thêm chunk cuối cùng
    if (currentChunk.text) {
      chunks.push(currentChunk);
    }

    return chunks;
  }

  private estimateTokens(text: string): number {
    // Ước tính: 1 token ≈ 4 ký tự cho tiếng Anh
    // Cho tiếng Việt có dấu, có thể cần điều chỉnh
    return Math.ceil(text.length / 3.5);
  }
}
