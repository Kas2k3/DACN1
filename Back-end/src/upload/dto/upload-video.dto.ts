import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UploadVideoDto {
  @ApiProperty({
    description: 'Tiêu đề của video bài giảng',
    example: 'Bài 1: Giới thiệu về Machine Learning',
    required: true,
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Mô tả chi tiết về nội dung video',
    example: 'Video giới thiệu các khái niệm cơ bản về Machine Learning, bao gồm supervised learning, unsupervised learning...',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Danh mục của video',
    example: 'Machine Learning',
    required: false,
  })
  @IsString()
  @IsOptional()
  category?: string;
}
