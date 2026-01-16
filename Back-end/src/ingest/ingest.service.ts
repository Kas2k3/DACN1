import { Injectable, Logger } from '@nestjs/common';
import { GeminiTranscribeService } from './gemini-transcribe.service';
import { ChunkService } from './chunk.service';
import { EmbeddingService } from '../embedding/embedding.service';
import { VectorService } from '../vector/vector.service';
import { randomUUID } from 'crypto';

@Injectable()
export class IngestService {
  private readonly logger = new Logger(IngestService.name);

  constructor(
    private geminiTranscribeService: GeminiTranscribeService,
    private chunkService: ChunkService,
    private embeddingService: EmbeddingService,
    private vectorService: VectorService,
  ) {
    this.logger.log('📦 IngestService initialized with Gemini');
  }

  async processVideo(
    videoId: string,
    audioPath: string,
    title: string,
    description?: string,
  ): Promise<void> {
    this.logger.log(`Starting ingest pipeline for video: ${videoId}`);

    try {
      // Bước 1: Transcribe audio với Gemini
      this.logger.log('Step 1: Transcribing audio with Gemini...');
      const segments = await this.geminiTranscribeService.transcribe(audioPath);
      this.logger.log(`Transcribed ${segments.length} segments`);

      // Bước 2: Chunk transcript
      this.logger.log('Step 2: Chunking transcript...');
      const chunks = this.chunkService.chunkTranscript(segments);
      this.logger.log(`Created ${chunks.length} chunks`);

      // Bước 3: Create embeddings
      this.logger.log('Step 3: Creating embeddings...');
      const texts = chunks.map((chunk) => chunk.text);
      const embeddings = await this.embeddingService.createBatchEmbeddings(texts);
      this.logger.log(`Created ${embeddings.length} embeddings`);

      // Bước 4: Store in vector database
      this.logger.log('Step 4: Storing in vector database...');
      const points = chunks.map((chunk, idx) => ({
        id: randomUUID(),
        vector: embeddings[idx],
        payload: {
          videoId,
          title,
          description: description || '',
          text: chunk.text,
          startTime: chunk.startTime,
          endTime: chunk.endTime,
          chunkIndex: idx,
        },
      }));

      await this.vectorService.upsertPoints(points);
      this.logger.log(`✅ Successfully processed video: ${videoId}`);
    } catch (error: any) {
      this.logger.error(
        `❌ Error processing video ${videoId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
