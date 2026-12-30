import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ enum: ['ok', 'degraded'] })
  status!: string;

  @ApiProperty({ example: 'TaskFlow API is running' })
  message!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  timestamp!: string;

  @ApiProperty({ enum: ['connected', 'not connected'] })
  database!: string;

  @ApiProperty({ example: 'TaskFlow' })
  application!: string;

  @ApiProperty({ example: 'development' })
  environment!: string;
}
