#!/bin/bash

echo "🚀 Starting Video RAG System..."

# Start Qdrant
echo "📦 Starting Qdrant..."
docker-compose up -d

# Wait for Qdrant
echo "⏳ Waiting for Qdrant to be ready..."
sleep 3

# Check Qdrant
if curl -s http://localhost:6333/ > /dev/null; then
    echo "✅ Qdrant is running!"
else
    echo "❌ Qdrant failed to start"
    exit 1
fi

# Start NestJS
echo "🎯 Starting NestJS server..."
npm run start:dev
