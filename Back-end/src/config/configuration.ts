export default () => ({
  port: parseInt(process.env.PORT || '3000', 10),

  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    embeddingModel: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
  },

  // Gemini Configuration (FREE)
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
  },

  // Qdrant Configuration
  qdrant: {
    url: process.env.QDRANT_URL || 'http://localhost:6333',
  },

  // Upload Configuration
  upload: {
    dir: process.env.UPLOAD_DIR || './uploads',
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '500000000', 10),
  },

  // Chunking Configuration
  chunk: {
    size: parseInt(process.env.CHUNK_SIZE || '400', 10),
    overlap: parseInt(process.env.CHUNK_OVERLAP || '50', 10),
  },
});
