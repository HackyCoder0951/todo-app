import { ApiProperty } from '@nestjs/swagger';
import { AssignmentStatus, TaskPriority, TaskStatus } from '../../generated/prisma/client';

export class AssignmentUserResponseDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: String, format: 'email' })
  email!: string;
}

export class AssignmentTaskResponseDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: String, enum: TaskStatus })
  status!: TaskStatus;

  @ApiProperty({ type: String, enum: TaskPriority })
  priority!: TaskPriority;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  dueDate!: string | null;
}

export class AssignmentResponseDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: AssignmentTaskResponseDto })
  task!: AssignmentTaskResponseDto;

  @ApiProperty({ type: AssignmentUserResponseDto })
  assignedBy!: AssignmentUserResponseDto;

  @ApiProperty({ type: AssignmentUserResponseDto })
  assignedTo!: AssignmentUserResponseDto;

  @ApiProperty({ type: Boolean })
  requiresAcceptance!: boolean;

  @ApiProperty({ type: String, enum: AssignmentStatus })
  status!: AssignmentStatus;

  @ApiProperty({ type: String, format: 'date-time' })
  assignedAt!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  respondedAt!: string | null;
}

