import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Post, Req, UseGuards } from '@nestjs/common';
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
import { excludeIndicatorRequestSchema } from '@pms/shared-types';
import { ApiErrorResponseDto } from '../../../common/dtos/api-response.dto.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { ParseGuidPipe } from '../../../common/pipes/parse-guid.pipe.js';
import type { AuthedUser } from '../../employees/types/authed-user.types.js';
import { parsed } from '../../review-cycles/controllers/parsed-input.js';
import { PipPlanningService } from '../services/pip-planning.service.js';

interface AuthedRequest {
  user: AuthedUser;
}

/** The failed indicators of a plan: exclusion, restore, and referral review (Pip-004, Pip-007, Pip-008). */
@ApiTags('PIP')
@Controller('pip-sources')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Unauthorized', type: ApiErrorResponseDto })
@ApiNotFoundResponse({ description: 'no indicator of a plan that you may plan', type: ApiErrorResponseDto })
@ApiConflictResponse({ description: 'a closed plan, or the state is already so', type: ApiErrorResponseDto })
export class PipSourcesController {
  constructor(private readonly planning: PipPlanningService) {}

  @Post(':id/exclusion')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'exclude a failed indicator with a reason' })
  @ApiOkResponse({ description: 'the indicator' })
  @ApiBadRequestResponse({ description: 'no reason', type: ApiErrorResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'a week covers the indicator', type: ApiErrorResponseDto })
  exclude(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.planning.exclude(req.user.userId, id, parsed(excludeIndicatorRequestSchema, body, 'body'));
  }

  @Delete(':id/exclusion')
  @ApiOperation({ summary: 'restore an excluded indicator' })
  @ApiOkResponse({ description: 'the indicator' })
  restore(@Param('id', ParseGuidPipe) id: string, @Req() req: AuthedRequest) {
    return this.planning.restore(req.user.userId, id);
  }

  @Post(':id/referral-review')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'mark the referral of a later failed indicator reviewed' })
  @ApiOkResponse({ description: 'the indicator' })
  @ApiUnprocessableEntityResponse({ description: 'the indicator is neither covered nor excluded', type: ApiErrorResponseDto })
  reviewReferral(@Param('id', ParseGuidPipe) id: string, @Req() req: AuthedRequest) {
    return this.planning.reviewReferral(req.user.userId, id);
  }
}
