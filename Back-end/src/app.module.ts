import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration';
import { UploadModule } from './upload/upload.module';
import { IngestModule } from './ingest/ingest.module';
import { EmbeddingModule } from './embedding/embedding.module';
import { VectorModule } from './vector/vector.module';
import { RagModule } from './rag/rag.module';
import { FunctionCallingModule } from './function-calling/function-calling.module';
import { VideoModule } from './video/video.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    UploadModule,
    IngestModule,
    EmbeddingModule,
    VectorModule,
    RagModule,
    FunctionCallingModule,
    VideoModule,
  ],
})
export class AppModule {}
