import { Module } from '@nestjs/common';

import { FunctionCallingController } from './function-calling.controller';
import { FunctionCallingService } from './function-calling.service';

import { RagModule } from '../rag/rag.module';
import { VectorModule } from '../vector/vector.module';
import { EmbeddingModule } from '../embedding/embedding.module';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [
    RagModule,
    VectorModule,
    EmbeddingModule,
    UploadModule,
  ],
  controllers: [
    FunctionCallingController,
  ],
  providers: [
    FunctionCallingService,
  ],
})
export class FunctionCallingModule {}
