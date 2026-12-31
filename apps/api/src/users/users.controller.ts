import { BadRequestException, Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../common/types/authenticated-request';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { UserProfileResponseDto } from './dto/user-profile-response.dto';
import { UserSearchResultDto } from './dto/user-search-result.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiTags('Users')
@ApiBearerAuth('access-token')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('search')
  @ApiOperation({ summary: 'Search registered users by name or email' })
  @ApiQuery({ name: 'q', type: String, minLength: 2, maxLength: 100 })
  @ApiOkResponse({ type: UserSearchResultDto, isArray: true })
  search(@Req() req: AuthenticatedRequest, @Query('q') query: string) {
    const q = query?.trim();
    if (!q || q.length < 2 || q.length > 100) {
      throw new BadRequestException('Search query must contain between 2 and 100 characters');
    }
    return this.users.search(q, req.user.userId);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get the authenticated user profile' })
  @ApiOkResponse({ description: 'Current user profile.', type: UserProfileResponseDto })
  getMe(@Req() req: AuthenticatedRequest) {
    return this.users.getMe(req.user.userId);
  }
}
