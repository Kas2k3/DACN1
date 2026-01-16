import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, Min, Max } from 'class-validator';

export class GenerateSummaryDto {
  @ApiProperty({
    example: 'bb3a972c-c186-40a7-b5d1-cc1d82a35937',
    description: 'Video ID to summarize',
  })
  @IsString()
  videoId: string;
}

export class GenerateQuizDto {
  @ApiProperty({
    example: 'bb3a972c-c186-40a7-b5d1-cc1d82a35937',
    description: 'Video ID to generate quiz from',
  })
  @IsString()
  videoId: string;

  @ApiProperty({
    example: 5,
    description: 'Number of questions to generate (default: 5)',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(20)
  numQuestions?: number;
}
