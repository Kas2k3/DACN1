import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class ChatMessageDto {
  @ApiProperty({ 
    example: 'user',
    description: 'Role of the message sender (user or assistant)'
  })
  @IsString()
  role: string;

  @ApiProperty({ 
    example: 'Tìm phần giới thiệu trong video',
    description: 'Content of the message'
  })
  @IsString()
  content: string;
}

export class ChatRequestDto {
  @ApiProperty({ 
    type: [ChatMessageDto],
    description: 'Array of chat messages'
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  messages: ChatMessageDto[];

  @ApiProperty({ 
    required: false,
    example: 'bb3a972c-c186-40a7-b5d1-cc1d82a35937',
    description: 'Video ID for context (optional)'
  })
  @IsOptional()
  @IsString()
  videoId?: string;
}
