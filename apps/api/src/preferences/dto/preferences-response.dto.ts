import { ApiProperty } from '@nestjs/swagger';

export class PreferencesResponseDto {
  @ApiProperty({ enum: ['dark', 'light'] })
  theme!: string;

  @ApiProperty({ example: false })
  compactTasks!: boolean;

  @ApiProperty({ enum: ['LOW', 'MEDIUM', 'HIGH'] })
  defaultPriority!: string;
}
