import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';

export class ReassignAssignmentDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  assignedToId!: string;

  @ApiPropertyOptional({ type: Boolean, default: false })
  @IsOptional()
  @IsBoolean()
  requiresAcceptance?: boolean;
}
