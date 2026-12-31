import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../common/types/authenticated-request';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateTaskDto } from './dto/create-task.dto';
import { DeleteTaskResponseDto, TaskResponseDto } from './dto/task-response.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
@ApiTags('Tasks')
@ApiBearerAuth('access-token')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Post()
  @ApiOperation({ summary: 'Create a task' })
  @ApiCreatedResponse({ description: 'Task created.', type: TaskResponseDto })
  create(
    @Req() req: AuthenticatedRequest,
    @Body(new ValidationPipe({ expectedType: CreateTaskDto })) dto: CreateTaskDto,
  ) {
    return this.tasks.create(req.user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List the current user’s tasks' })
  @ApiOkResponse({
    description: 'Tasks ordered by creation date, newest first.',
    type: TaskResponseDto,
    isArray: true,
  })
  findAll(@Req() req: AuthenticatedRequest) {
    return this.tasks.findAll(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a task by ID' })
  @ApiOkResponse({ description: 'Task details.', type: TaskResponseDto })
  findOne(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.findOne(req.user.userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task' })
  @ApiOkResponse({ description: 'Updated task.', type: TaskResponseDto })
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ValidationPipe({ expectedType: UpdateTaskDto })) dto: UpdateTaskDto,
  ) {
    return this.tasks.update(req.user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a task' })
  @ApiOkResponse({ description: 'Deletion result.', type: DeleteTaskResponseDto })
  remove(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.remove(req.user.userId, id);
  }
}
