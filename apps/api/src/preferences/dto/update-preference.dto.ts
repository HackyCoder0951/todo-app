import { IsBoolean, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

enum Theme {
  DARK = 'dark',
  LIGHT = 'light',
}

enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export class UpdatePreferencesDto {
  @ApiProperty({ type: String, enum: Theme, example: Theme.DARK })
  @IsEnum(Theme)
  theme!: Theme;

  @ApiProperty({ type: Boolean, example: false })
  @IsBoolean()
  compactTasks!: boolean;

  @ApiProperty({ type: String, enum: Priority, example: Priority.MEDIUM })
  @IsEnum(Priority)
  defaultPriority!: Priority;
}
