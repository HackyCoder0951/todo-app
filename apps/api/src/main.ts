import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { setupOpenApi } from './openapi';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
  );

  setupOpenApi(app);

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT') ?? 3000;
  app.enableCors({ origin: config.get<string>('WEB_ORIGIN') ?? 'http://localhost:5173' });
  await app.listen(port);
  console.log(`${config.get<string>('APP_NAME') ?? 'TaskFlow'} API listening on ${port}`);
}
bootstrap();
