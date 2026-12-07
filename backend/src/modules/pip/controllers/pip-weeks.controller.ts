import { Body, Controller, HttpCode, HttpStatus, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import {
  assessPlanWeekRequestSchema,
  planWeekProgressRequestSchema,
  planWeekRequestSchema,
  returnPlanWeekRequestSchema,
} from '@pms/shared-types';
import { ApiErrorResponseDto } from '../../../common/dtos/api-response.dto.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { ParseGuidPipe } from '../../../common/pipes/parse-guid.pipe.js';
import type { AuthedUser } from '../../employees/types/authed-user.types.js';
import { parsed } from '../../review-cycles/controllers/parsed-input.js';
import { PipOutcomesService } from '../services/pip-outcomes.service.js';
import { PipPlanningService } from '../services/pip-planning.service.js';
import { PipProgressService } from '../services/pip-progress.service.js';

interface AuthedRequest {
  user: AuthedUser;
}

/**
 * The weeks of a plan. Staff edit a week before the plan starts (Pip-006), return and assess it
 * (Pip-009, Pip-010); the employee reports progress on it (Pip-009).
 */
@ApiTags('PIP')
@Controller('pip-weeks')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Unauthorized', type: ApiErrorResponseDto })
export class PipWeeksController {
  constructor(
    private readonly planning: PipPlanningService,
    private readonly progress: PipProgressService,
    private readonly outcomes: PipOutcomesService,
  ) {}

  @Put(':id/progress')
  @ApiOperation({ summary: 'save or submit your progress on a week of your active plan (Pip-009)' })
  @ApiOkResponse({ description: 'the update' })
  @ApiConflictResponse({ description: 'submitted, assessed, or the plan is not active', type: ApiErrorResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'a future week, or a final submit before the last day', type: ApiErrorResponseDto })
  saveProgress(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.progress.saveProgress(req.user.userId, id, parsed(planWeekProgressRequestSchema, body, 'body'));
  }

  @Post(':id/return')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'return a submitted update for a correction, with a reason (Pip-009)' })
  @ApiOkResponse({ description: 'the update' })
  @ApiConflictResponse({ description: 'no submitted update, or the week is assessed', type: ApiErrorResponseDto })
  returnUpdate(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.outcomes.returnUpdate(req.user.userId, id, parsed(returnPlanWeekRequestSchema, body, 'body'));
  }

  @Post(':id/assess')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'assess a week on or after its last day; the server derives the outcome (Pip-010)' })
  @ApiOkResponse({ description: 'the assessment' })
  @ApiConflictResponse({ description: 'already assessed, or the plan is not active', type: ApiErrorResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'before the last day, or a missed update with no reason', type: ApiErrorResponseDto })
  assess(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.outcomes.assess(req.user.userId, id, parsed(assessPlanWeekRequestSchema, body, 'body'));
  }

  @Put(':id')
  @ApiOperation({ summary: 'edit a week of a plan that has not started' })
  @ApiOkResponse({ description: 'the week' })
  @ApiBadRequestResponse({ description: 'not 7 days, or a bad field', type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ description: 'no week that you may plan', type: ApiErrorResponseDto })
  @ApiConflictResponse({ description: 'the plan has started', type: ApiErrorResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'an overlap, or a source that is covered or excluded', type: ApiErrorResponseDto })
  update(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.planning.updateWeek(req.user.userId, id, parsed(planWeekRequestSchema, body, 'body'));
  }
}
