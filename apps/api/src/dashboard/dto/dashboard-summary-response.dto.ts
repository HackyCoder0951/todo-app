import { ApiProperty } from '@nestjs/swagger';

export class DashboardSummaryResponseDto {
  @ApiProperty({ example: 12 })
  total!: number;

  @ApiProperty({ example: 4 })
  todo!: number;

  @ApiProperty({ example: 3 })
  inProgress!: number;

  @ApiProperty({ example: 5 })
  done!: number;
}
