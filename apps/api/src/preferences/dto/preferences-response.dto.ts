import { ApiProperty } from '@nestjs/swagger';

export class PreferencesResponseDto {
  @ApiProperty({ type: String, enum: ['dark', 'light'] })
  theme!: string;

  @ApiProperty({ type: Boolean, example: false })
  compactTasks!: boolean;

  @ApiProperty({ type: String, enum: ['LOW', 'MEDIUM', 'HIGH'] })
  defaultPriority!: string;
}
