import { Module } from '@nestjs/common';
import { IngestService } from './ingest.service';
import { GeminiTranscribeService } from './gemini-transcribe.service';  // ✅ ĐÚNG
import { ChunkService } from './chunk.service';
import { EmbeddingModule } from '../embedding/embedding.module';
import { VectorModule } from '../vector/vector.module';

@Module({
  imports: [EmbeddingModule, VectorModule],
  providers: [
    IngestService, 
    GeminiTranscribeService,  // ✅ ĐÚNG
    ChunkService
  ],
  exports: [IngestService],
})
export class IngestModule {}
