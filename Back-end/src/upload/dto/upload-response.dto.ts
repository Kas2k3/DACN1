import { ApiProperty } from '@nestjs/swagger';

export class UploadResponseDto {
  @ApiProperty({ example: 200 })
  statusCode: number;

  @ApiProperty({ example: 'Video uploaded successfully and is being processed' })
  message: string;

  @ApiProperty({
    example: {
      videoId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      title: 'Bài 1: Giới thiệu về Machine Learning',
      duration: 1234.56,
      size: 45678900,
      status: 'processing',
    },
  })
  data: {
    videoId: string;
    title: string;
    duration: number;
    size: number;
    status: string;
  };
}
