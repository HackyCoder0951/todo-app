import { Body, Controller, Get, Patch, Req, UseGuards, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../common/types/authenticated-request';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { UpdatePreferencesDto } from './dto/update-preference.dto';
import { PreferencesResponseDto } from './dto/preferences-response.dto';
import { PreferencesService } from './preferences.service';

@Controller('users/me/preferences')
@UseGuards(JwtAuthGuard)
@ApiTags('Preferences')
@ApiBearerAuth('access-token')
export class PreferencesController {
  constructor(private readonly preferences: PreferencesService) {}

  @Get()
  @ApiOperation({ summary: 'Get the authenticated user’s preferences' })
  @ApiOkResponse({
    description: 'Current theme, compact task setting, and default priority.',
    type: PreferencesResponseDto,
  })
  get(@Req() req: AuthenticatedRequest) {
    return this.preferences.get(req.user.userId);
  }

  @Patch()
  @ApiOperation({ summary: 'Update the authenticated user’s preferences' })
  @ApiOkResponse({ description: 'Updated preferences.', type: PreferencesResponseDto })
  update(
    @Req() req: AuthenticatedRequest,
    @Body(new ValidationPipe({ expectedType: UpdatePreferencesDto })) dto: UpdatePreferencesDto,
  ) {
    return this.preferences.update(req.user.userId, dto);
  }
}
