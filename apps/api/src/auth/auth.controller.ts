import { Body, Controller, Post } from '@nestjs/common';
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
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Log in' })
  @ApiCreatedResponse({
    description: 'Credentials accepted; returns the user and an access token.',
    type: AuthResponseDto,
  })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }
}
