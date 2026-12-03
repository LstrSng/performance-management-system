import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import {
  cancelPlanRequestSchema,
  closePlanRequestSchema,
  createManualPlanRequestSchema,
  fileListQuerySchema,
  planWeekRequestSchema,
} from '@pms/shared-types';
import { ApiErrorResponseDto } from '../../../common/dtos/api-response.dto.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { ParseGuidPipe } from '../../../common/pipes/parse-guid.pipe.js';
import type { AuthedUser } from '../../employees/types/authed-user.types.js';
import { parsed } from '../../review-cycles/controllers/parsed-input.js';
import { PipOutcomesService } from '../services/pip-outcomes.service.js';
import { PipPlanningService } from '../services/pip-planning.service.js';
import { PipPlansService } from '../services/pip-plans.service.js';
import { PipProgressService } from '../services/pip-progress.service.js';

interface AuthedRequest {
  user: AuthedUser;
}

/**
 * Performance improvement plans (PRD section 12). Every role reads by scope; HR and the
 * current manager of the employee enroll. The service checks each role, so no route guard.
 */
@ApiTags('PIP')
@Controller('pip-plans')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Unauthorized', type: ApiErrorResponseDto })
export class PipPlansController {
  constructor(
    private readonly service: PipPlansService,
    private readonly planning: PipPlanningService,
    private readonly progress: PipProgressService,
    private readonly outcomes: PipOutcomesService,
  ) {}

  @Post(':id/acknowledgement')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'acknowledge your own plan once (Pip-001)' })
  @ApiOkResponse({ description: 'the plan' })
  @ApiForbiddenResponse({ description: 'not the employee of the plan', type: ApiErrorResponseDto })
  @ApiConflictResponse({ description: 'already acknowledged, or closed', type: ApiErrorResponseDto })
  acknowledge(@Param('id', ParseGuidPipe) id: string, @Req() req: AuthedRequest) {
    return this.progress.acknowledge(req.user.userId, id);
  }

  @Post(':id/close')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'close an active plan with a note; the outcome follows the latest week of each chain (Pip-012)' })
  @ApiOkResponse({ description: 'the closed plan' })
  @ApiConflictResponse({ description: 'not active', type: ApiErrorResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'every blocker, one detail each', type: ApiErrorResponseDto })
  close(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.outcomes.close(req.user.userId, id, parsed(closePlanRequestSchema, body, 'body'));
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'cancel an open plan with a reason (Pip-012)' })
  @ApiOkResponse({ description: 'the cancelled plan' })
  @ApiConflictResponse({ description: 'already closed', type: ApiErrorResponseDto })
  cancel(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.outcomes.cancel(req.user.userId, id, parsed(cancelPlanRequestSchema, body, 'body'));
  }

  @Get()
  @ApiOperation({ summary: 'list the plans you may read: your own, your team (manager), or the company (HR)' })
  @ApiQuery({ name: 'employeeId', required: false })
  @ApiOkResponse({ description: 'newest first' })
  @ApiBadRequestResponse({ description: 'a bad or unknown query key', type: ApiErrorResponseDto })
  list(@Query() query: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.service.list(req.user.userId, parsed(fileListQuerySchema, query, 'query'));
  }

  @Get(':id')
  @ApiOperation({ summary: 'get one plan with its sources, weeks, updates, and assessments' })
  @ApiNotFoundResponse({ description: 'no plan that you may read', type: ApiErrorResponseDto })
  get(@Param('id', ParseGuidPipe) id: string, @Req() req: AuthedRequest) {
    return this.service.get(req.user.userId, id);
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'get the audit history of a plan (HR, manager of the employee)' })
  @ApiForbiddenResponse({ description: 'the employee of the plan', type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ description: 'no plan that you may read', type: ApiErrorResponseDto })
  history(@Param('id', ParseGuidPipe) id: string, @Req() req: AuthedRequest) {
    return this.service.history(req.user.userId, id);
  }

  @Post()
  @ApiOperation({ summary: 'enroll an employee in a manual plan, in draft (HR, manager of the employee)' })
  @ApiCreatedResponse({ description: 'the new plan' })
  @ApiBadRequestResponse({ description: 'a missing title or reason, or a bad field', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'an employee, or a plan about yourself', type: ApiErrorResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'an employee outside your scope, or a result that does not fit', type: ApiErrorResponseDto })
  create(@Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.service.create(req.user.userId, parsed(createManualPlanRequestSchema, body, 'body'));
  }

  @Post(':id/weeks')
  @ApiOperation({ summary: 'plan a week before the plan starts, or a follow-up week of an active plan (Pip-006, Pip-011)' })
  @ApiCreatedResponse({ description: 'the new week' })
  @ApiBadRequestResponse({ description: 'not 7 days, or a follow-up with no reason', type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: 'not the staff of the plan, or your own plan', type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ description: 'no plan that you may plan', type: ApiErrorResponseDto })
  @ApiConflictResponse({ description: 'a plan in a state that takes no such week', type: ApiErrorResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'an overlap, or a source that is covered, excluded, or not of the plan', type: ApiErrorResponseDto })
  planWeek(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.planning.planWeek(req.user.userId, id, parsed(planWeekRequestSchema, body, 'body'));
  }

  @Post(':id/activation')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'start a draft plan once every source is covered or excluded (Pip-006)' })
  @ApiOkResponse({ description: 'the active plan' })
  @ApiConflictResponse({ description: 'not a draft', type: ApiErrorResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'every blocker, one detail each', type: ApiErrorResponseDto })
  activate(@Param('id', ParseGuidPipe) id: string, @Req() req: AuthedRequest) {
    return this.planning.activate(req.user.userId, id);
  }
}
