import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../common/types/authenticated-request';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AssignmentResponseDto } from './dto/assignment-response.dto';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { ReassignAssignmentDto } from './dto/reassign-assignment.dto';
import { RespondAssignmentDto } from './dto/respond-assignment.dto';
import { AssignmentsService } from './assignments.service';

@Controller('assignments')
@UseGuards(JwtAuthGuard)
@ApiTags('Assignments')
@ApiBearerAuth('access-token')
export class AssignmentsController {
  constructor(private readonly assignments: AssignmentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a task and assign it to a registered user' })
  @ApiCreatedResponse({ type: AssignmentResponseDto })
  create(@Req() req: AuthenticatedRequest, @Body(new ValidationPipe({ expectedType: CreateAssignmentDto })) dto: CreateAssignmentDto) {
    return this.assignments.create(req.user.userId, dto);
  }

  @Get('incoming')
  @ApiOperation({ summary: 'List assignments sent to the authenticated user' })
  @ApiOkResponse({ type: AssignmentResponseDto, isArray: true })
  incoming(@Req() req: AuthenticatedRequest) {
    return this.assignments.incoming(req.user.userId);
  }

  @Get('outgoing')
  @ApiOperation({ summary: 'List assignments created by the authenticated user' })
  @ApiOkResponse({ type: AssignmentResponseDto, isArray: true })
  outgoing(@Req() req: AuthenticatedRequest) {
    return this.assignments.outgoing(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an assignment available to the authenticated sender or recipient' })
  @ApiOkResponse({ type: AssignmentResponseDto })
  findOne(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.assignments.findOne(req.user.userId, id);
  }

  @Patch(':id/respond')
  @ApiOperation({ summary: 'Accept or reject an assignment that requires acceptance' })
  @ApiOkResponse({ type: AssignmentResponseDto })
  respond(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ValidationPipe({ expectedType: RespondAssignmentDto })) dto: RespondAssignmentDto,
  ) {
    return this.assignments.respond(req.user.userId, id, dto);
  }

  @Patch(':id/reassign')
  @ApiOperation({ summary: 'Cancel the current assignment and assign the task to another user' })
  @ApiOkResponse({ type: AssignmentResponseDto })
  reassign(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ValidationPipe({ expectedType: ReassignAssignmentDto })) dto: ReassignAssignmentDto,
  ) {
    return this.assignments.reassign(req.user.userId, id, dto);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel an assignment created from the authenticated user’s task' })
  @ApiOkResponse({ type: AssignmentResponseDto })
  cancel(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.assignments.cancel(req.user.userId, id);
  }
}
