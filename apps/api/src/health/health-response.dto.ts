import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ type: String, enum: ['ok', 'degraded'] })
  status!: string;

  @ApiProperty({ type: String, example: 'TaskFlow API is running' })
  message!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  timestamp!: string;

  @ApiProperty({ type: String, enum: ['connected', 'not connected'] })
  database!: string;

  @ApiProperty({ type: String, example: 'TaskFlow' })
  application!: string;

  @ApiProperty({ type: String, example: 'development' })
  environment!: string;
}
