import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QdrantClient } from '@qdrant/js-client-rest';

@Injectable()
export class VectorService {
  private readonly logger = new Logger(VectorService.name);
  private readonly client: QdrantClient;
  private readonly collectionName = 'video_transcripts';

  constructor(private readonly configService: ConfigService) {
    const qdrantUrl = this.configService.get<string>('qdrant.url');
    this.client = new QdrantClient({ url: qdrantUrl });
    this.initCollection();
  }

  private async initCollection() {
    try {
      const collections = await this.client.getCollections();
      const exists = collections.collections.some(
        (c) => c.name === this.collectionName,
      );

      if (exists) {
        const collectionInfo = await this.client.getCollection(
          this.collectionName,
        );

        const vectorConfig = collectionInfo.config?.params?.vectors;
        const currentDim =
          typeof vectorConfig === 'object' && 'size' in vectorConfig
            ? vectorConfig.size
            : 0;

        this.logger.log(
          `Collection "${this.collectionName}" exists with dimension: ${currentDim}`,
        );

        if (currentDim !== 768) {
          this.logger.warn(
            `⚠️ Dimension mismatch! Expected 768, got ${currentDim}`,
          );

          this.logger.log(`Deleting old collection...`);
          await this.client.deleteCollection(this.collectionName);

          this.logger.log(`Creating new collection with dimension 768...`);
          await this.client.createCollection(this.collectionName, {
            vectors: {
              size: 768,
              distance: 'Cosine',
            },
          });

          this.logger.log(`✅ Created new collection with dimension 768`);
        } else {
          this.logger.log(`✅ Collection dimension is correct (768)`);
        }
      } else {
        this.logger.log(
          `Creating collection "${this.collectionName}" with dimension 768...`,
        );

        await this.client.createCollection(this.collectionName, {
          vectors: {
            size: 768,
            distance: 'Cosine',
          },
        });

        this.logger.log(
          `✅ Collection "${this.collectionName}" created`,
        );
      }
    } catch (error: any) {
      this.logger.error(`Collection init error: ${error.message}`);
      throw error;
    }
  }

  async upsertPoints(points: any[]) {
    try {
      this.logger.log(`Upserting ${points.length} points...`);

      if (points.length > 0) {
        this.logger.log(
          `First point ID: ${points[0].id} (type: ${typeof points[0].id})`,
        );
        this.logger.log(
          `Vector dimension: ${points[0].vector.length}`,
        );
      }

      await this.client.upsert(this.collectionName, {
        wait: true,
        points,
      });

      this.logger.log(`✅ Upserted ${points.length} points`);
    } catch (error: any) {
      this.logger.error(`Upsert error: ${error.message}`);

      if (error.data) {
        this.logger.error(
          `Error detail: ${JSON.stringify(error.data)}`,
        );
      }

      throw error;
    }
  }

  async search(
    vector: number[],
    videoId?: string,
    limit = 5,
  ) {
    try {
      const filter = videoId
        ? {
          must: [
            {
              key: 'videoId',
              match: { value: videoId },
            },
          ],
        }
        : undefined;

      return await this.client.search(this.collectionName, {
        vector,
        limit,
        filter,
        with_payload: true,
      });
    } catch (error: any) {
      this.logger.error(`Search error: ${error.message}`);
      throw error;
    }
  }

  async deleteByVideoId(videoId: string) {
    try {
      await this.client.delete(this.collectionName, {
        filter: {
          must: [
            {
              key: 'videoId',
              match: { value: videoId },
            },
          ],
        },
      });

      this.logger.log(`✅ Deleted vectors for video: ${videoId}`);
    } catch (error: any) {
      this.logger.error(`Delete error: ${error.message}`);
      throw error;
    }
  }

  /**
  * Scroll all chunks for a video (for summary/quiz generation)
  */
  async scrollAllChunks(videoId: string): Promise<any[]> {
    try {
      this.logger.log(`Scrolling all chunks for video: ${videoId}`);

      const allPoints: any[] = [];
      // ✅ FIX: Accept all possible types from Qdrant
      let offset: string | number | Record<string, unknown> | null | undefined = undefined;
      const limit = 100;

      while (true) {
        const response = await this.client.scroll(this.collectionName, {
          filter: {
            must: [
              {
                key: 'videoId',
                match: { value: videoId },
              },
            ],
          },
          limit,
          offset: offset as any, // ✅ Cast to any for Qdrant API
          with_payload: true,
          with_vector: false,
        });

        // No points - break
        if (!response.points || response.points.length === 0) {
          break;
        }

        allPoints.push(...response.points);

        // ✅ Check if has next page
        const nextOffset = response.next_page_offset;
        if (!nextOffset) { // null, undefined, empty string
          break;
        }

        offset = nextOffset;

        // Safety: prevent infinite loop
        if (allPoints.length > 10000) {
          this.logger.warn(`Stopped scrolling at 10k chunks for video ${videoId}`);
          break;
        }
      }

      this.logger.log(`Retrieved ${allPoints.length} total chunks for video ${videoId}`);

      return allPoints;
    } catch (error: any) {
      this.logger.error(`Scroll all chunks error: ${error.message}`);
      throw error;
    }
  }
}
