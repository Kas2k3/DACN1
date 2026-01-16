import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class QueryDto {
  @ApiProperty({
    example: 'Machine Learning là gì?',
    description: 'Câu hỏi về nội dung video',
  })
  @IsString()
  question: string;

  @ApiProperty({
    required: false,
    example: 'bb3a972c-c186-40a7-b5d1-cc1d82a35937',
    description: 'ID của video cần tìm kiếm (không bắt buộc)',
  })
  @IsOptional()
  @IsString()
  videoId?: string;
}