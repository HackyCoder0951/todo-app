import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class HealthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly prismaService: PrismaService,
  ) {}

  async checkHealth() {
    const databaseConnected = await this.prismaService.checkConnection();

    return {
      status: databaseConnected ? 'ok' : 'degraded',
      message: 'TaskFlow API is running',
      timestamp: new Date().toISOString(),
      database: databaseConnected ? 'connected' : 'not connected',
      application: this.configService.get('APP_NAME') ?? 'TaskFlow API',
      environment: this.configService.get('NODE_ENV') ?? 'development',
    };
  }
}
