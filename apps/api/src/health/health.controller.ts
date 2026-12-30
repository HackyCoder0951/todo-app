import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthResponseDto } from './health-response.dto';

@Controller('health')
@ApiTags('Health')
export class HealthController {
  @Get() // an decorator that defines a GET endpoint for the health check
  @ApiOperation({ summary: 'Check API and database health' })
  @ApiOkResponse({
    description: 'Health status, application name, and database connection state.',
    type: HealthResponseDto,
  })
  checkHealth() {
    return this.healthService.checkHealth(); // calls the checkHealth method of the HealthService to get the health status
  }

  constructor(private readonly healthService: HealthService) {}
}
