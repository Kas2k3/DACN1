import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class EmbeddingService {
  private readonly logger = new Logger(EmbeddingService.name);
  private readonly genAI: GoogleGenerativeAI;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('gemini.apiKey');
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY not configured in .env');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.logger.log('✅ Gemini Embedding Service initialized');
  }

  async createBatchEmbeddings(texts: string[]): Promise<number[][]> {
    try {
      this.logger.log(`Creating embeddings for ${texts.length} texts with Gemini`);

      const model = this.genAI.getGenerativeModel({ 
        model: 'text-embedding-004' 
      });

      const embeddings: number[][] = [];

      // Process in batches to avoid rate limits
      for (let i = 0; i < texts.length; i++) {
        const text = texts[i];
        this.logger.log(`Embedding ${i + 1}/${texts.length}...`);
        
        const result = await model.embedContent(text);
        embeddings.push(result.embedding.values);
        
        // Small delay to avoid rate limits
        if (i < texts.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      this.logger.log(`✅ Created ${embeddings.length} embeddings (${embeddings[0]?.length} dimensions)`);
      return embeddings;
    } catch (error) {
      this.logger.error(`❌ Batch embedding error: ${error.message}`);
      throw error;
    }
  }

  async createEmbedding(text: string): Promise<number[]> {
    try {
      const model = this.genAI.getGenerativeModel({ 
        model: 'text-embedding-004' 
      });
      
      const result = await model.embedContent(text);
      return result.embedding.values;
    } catch (error) {
      this.logger.error(`❌ Embedding error: ${error.message}`);
      throw error;
    }
  }
}
