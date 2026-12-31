import { Controller, Get, Param, ParseUUIDPipe, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../common/types/authenticated-request';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { NotificationResponseDto } from './dto/notification-response.dto';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
@ApiTags('Notifications')
@ApiBearerAuth('access-token')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List the authenticated user’s notifications' })
  @ApiOkResponse({ type: NotificationResponseDto, isArray: true })
  list(@Req() req: AuthenticatedRequest) {
    return this.notifications.list(req.user.userId);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all of the authenticated user’s notifications as read' })
  @ApiOkResponse({ description: 'Returns the number of notifications marked as read.' })
  markAllRead(@Req() req: AuthenticatedRequest) {
    return this.notifications.markAllRead(req.user.userId);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark one of the authenticated user’s notifications as read' })
  @ApiOkResponse({ description: 'Notification marked as read.' })
  markRead(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.notifications.markRead(req.user.userId, id);
  }
}
