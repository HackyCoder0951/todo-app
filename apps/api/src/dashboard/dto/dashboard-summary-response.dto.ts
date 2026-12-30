import { ApiProperty } from '@nestjs/swagger';

export class DashboardSummaryResponseDto {
  @ApiProperty({ type: Number, example: 12 })
  total!: number;

  @ApiProperty({ type: Number, example: 4 })
  todo!: number;

  @ApiProperty({ type: Number, example: 3 })
  inProgress!: number;

  @ApiProperty({ type: Number, example: 5 })
  done!: number;
}
