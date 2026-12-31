import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const MAX_LOGIN_ATTEMPTS = 5;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('Email is already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: { name: dto.name.trim(), email, passwordHash },
      select: { id: true, name: true, email: true, createdAt: true },
    });
    return { user, accessToken: await this.signToken(user.id, user.email) };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check whether the account is currently locked.
    if (user.loginLockedUntil && user.loginLockedUntil > new Date()) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((user.loginLockedUntil.getTime() - Date.now()) / 1000),
      );

      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: 'Too many failed login attempts. Try again later.',
          remainingAttempts: 0,
          retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);

    if (!passwordMatches) {
      const updatedUsers = await this.prisma.$queryRaw<
        Array<{
          failedLoginAttempts: number;
          loginLockedUntil: Date | null;
        }>
      >`
        UPDATE "users"
        SET
          "failedLoginAttempts" = CASE
            WHEN "loginLockedUntil" IS NOT NULL
              AND "loginLockedUntil" <= NOW()
            THEN 1
            ELSE "failedLoginAttempts" + 1
          END,

          "loginLockedUntil" = CASE
            WHEN "loginLockedUntil" IS NOT NULL
              AND "loginLockedUntil" <= NOW()
            THEN NULL

            WHEN "failedLoginAttempts" + 1 >= ${MAX_LOGIN_ATTEMPTS}
            THEN NOW() + INTERVAL '15 minutes'

            ELSE "loginLockedUntil"
          END

        WHERE
          "id" = ${user.id}::uuid
          AND (
            "loginLockedUntil" IS NULL
            OR "loginLockedUntil" <= NOW()
          )

        RETURNING
          "failedLoginAttempts",
          "loginLockedUntil";
      `;

      // Another request may have locked the account.
      if (updatedUsers.length === 0) {
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            message: 'Too many failed login attempts. Try again later.',
            remainingAttempts: 0,
            retryAfterSeconds: 900,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      const updatedUser = updatedUsers[0];

      const remainingAttempts = Math.max(0, MAX_LOGIN_ATTEMPTS - updatedUser.failedLoginAttempts);

      if (remainingAttempts === 0) {
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            message: 'Too many failed login attempts. Try again after 15 minutes.',
            remainingAttempts: 0,
            retryAfterSeconds: 900,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      throw new UnauthorizedException({
        message: 'Invalid email or password',
        remainingAttempts,
      });
    }

    // Successful login: reset account security counters.
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        loginLockedUntil: null,
      },
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
      accessToken: await this.signToken(user.id, user.email),
    };
  }

  private signToken(userId: string, email: string) {
    return this.jwt.signAsync({ sub: userId, email });
  }
}
