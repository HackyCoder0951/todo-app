import { Body, Controller, Post, ValidationPipe } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthResponseDto } from './dto/auth-response.dto';

@Controller('auth')
@ApiTags('Authentication')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register an account' })
  @ApiCreatedResponse({
    description: 'Account created; returns the user and an access token.',
    type: AuthResponseDto,
  })
  register(@Body(new ValidationPipe({ expectedType: RegisterDto })) dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @Throttle({
    auth: {
      limit: 5,
      ttl: 60_000,
    },
  })
  @ApiOperation({ summary: 'Log in' })
  @ApiCreatedResponse({
    description: 'Credentials accepted; returns the user and an access token.',
    type: AuthResponseDto,
  })
  login(@Body(new ValidationPipe({ expectedType: LoginDto })) dto: LoginDto) {
    return this.auth.login(dto);
  }
}
