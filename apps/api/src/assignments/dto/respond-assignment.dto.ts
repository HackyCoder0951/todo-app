import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

export enum AssignmentDecision {
  ACCEPT = 'ACCEPT',
  REJECT = 'REJECT',
}

export class RespondAssignmentDto {
  @ApiProperty({ type: String, enum: AssignmentDecision })
  @IsEnum(AssignmentDecision)
  decision!: AssignmentDecision;
}
