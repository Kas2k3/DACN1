import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Enable CORS
  app.enableCors({
    origin: ['http://localhost:3001', 'http://localhost:3002'], // Frontend URLs
    credentials: true,
  });

  // Validation pipe
  app.useGlobalPipes(new ValidationPipe());

  // ✅ SERVE STATIC FILES - THÊM ĐOẠN NÀY
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  // Swagger
  const config = new DocumentBuilder()
    .setTitle('Video RAG API')
    .setDescription('API for Video RAG system')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(3000);
  console.log('🚀 Server is running on http://localhost:3000');
  console.log('📚 Swagger docs: http://localhost:3000/api');
  console.log('📁 Static files: http://localhost:3000/uploads/');
}
bootstrap();
