import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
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
  cancelNteRequestSchema,
  closeNteRequestSchema,
  fileListQuerySchema,
  respondToNteRequestSchema,
  saveNteRequestSchema,
} from '@pms/shared-types';
import { ApiErrorResponseDto } from '../../../common/dtos/api-response.dto.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { ParseGuidPipe } from '../../../common/pipes/parse-guid.pipe.js';
import type { AuthedUser } from '../../employees/types/authed-user.types.js';
import { AdminRoleGuard } from '../../employees/guards/admin-role.guard.js';
import { parsed } from '../../review-cycles/controllers/parsed-input.js';
import { NteNoticesService } from '../services/nte-notices.service.js';

interface AuthedRequest {
  user: AuthedUser;
}

/**
 * Notices to explain (PRD 11). Every signed-in role may read: the service shows HR the company,
 * a manager the team, and an employee their own. The HR routes check the role before any lookup.
 */
@ApiTags('202 Files')
@Controller('nte-notices')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Unauthorized', type: ApiErrorResponseDto })
export class NteNoticesController {
  constructor(private readonly service: NteNoticesService) {}

  @Get()
  @ApiOperation({ summary: 'list the notices that you may see' })
  @ApiQuery({ name: 'employeeId', required: false })
  @ApiOkResponse({ description: 'HR: every notice of the company. Others: issued, responded, and closed ones of yourself or your team' })
  @ApiBadRequestResponse({ description: 'a bad or unknown query key', type: ApiErrorResponseDto })
  list(@Query() query: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.service.list(req.user.userId, parsed(fileListQuerySchema, query, 'query'));
  }

  @Get(':id')
  @ApiOperation({ summary: 'get one notice' })
  @ApiNotFoundResponse({ description: 'no notice that you may see', type: ApiErrorResponseDto })
  get(@Param('id', ParseGuidPipe) id: string, @Req() req: AuthedRequest) {
    return this.service.get(req.user.userId, id);
  }

  @Post()
  @UseGuards(AdminRoleGuard)
  @ApiOperation({ summary: 'save a draft notice (HR)' })
  @ApiForbiddenResponse({ description: 'not HR', type: ApiErrorResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'not an active employee of the company, or a deadline before today', type: ApiErrorResponseDto })
  create(@Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.service.create(req.user.userId, parsed(saveNteRequestSchema, body, 'body'));
  }

  @Put(':id')
  @UseGuards(AdminRoleGuard)
  @ApiOperation({ summary: 'edit a draft notice (HR)' })
  @ApiConflictResponse({ description: 'the notice is no longer a draft', type: ApiErrorResponseDto })
  update(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.service.update(req.user.userId, id, parsed(saveNteRequestSchema, body, 'body'));
  }

  @Post(':id/issuance')
  @UseGuards(AdminRoleGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'issue a draft: its content locks and the employee gets a notification (HR)' })
  @ApiConflictResponse({ description: 'not a draft', type: ApiErrorResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'the employee left, or the deadline passed', type: ApiErrorResponseDto })
  issue(@Param('id', ParseGuidPipe) id: string, @Req() req: AuthedRequest) {
    return this.service.issue(req.user.userId, id);
  }

  @Post(':id/read-receipt')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'record that you opened your notice; only the first opening is kept' })
  @ApiNotFoundResponse({ description: 'not your notice, or not one that you may see', type: ApiErrorResponseDto })
  recordRead(@Param('id', ParseGuidPipe) id: string, @Req() req: AuthedRequest) {
    return this.service.recordRead(req.user.userId, id);
  }

  @Post(':id/response')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'submit your one explanation, also after the deadline while the notice is open' })
  @ApiConflictResponse({ description: 'already explained, or closed', type: ApiErrorResponseDto })
  respond(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.service.respond(req.user.userId, id, parsed(respondToNteRequestSchema, body, 'body'));
  }

  @Post(':id/closure')
  @UseGuards(AdminRoleGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'close a notice; before the deadline passes it needs an exception reason (HR)' })
  @ApiConflictResponse({ description: 'not open', type: ApiErrorResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'an early close without a reason', type: ApiErrorResponseDto })
  close(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.service.close(req.user.userId, id, parsed(closeNteRequestSchema, body, 'body'));
  }

  @Post(':id/cancellation')
  @UseGuards(AdminRoleGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'cancel a draft or an open notice with a reason (HR)' })
  @ApiConflictResponse({ description: 'explained or closed already', type: ApiErrorResponseDto })
  cancel(@Param('id', ParseGuidPipe) id: string, @Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.service.cancel(req.user.userId, id, parsed(cancelNteRequestSchema, body, 'body'));
  }

  @Get(':id/history')
  @UseGuards(AdminRoleGuard)
  @ApiOperation({ summary: 'the audit events of a notice, oldest first (HR)' })
  @ApiNotFoundResponse({ description: 'no notice of your company', type: ApiErrorResponseDto })
  history(@Param('id', ParseGuidPipe) id: string, @Req() req: AuthedRequest) {
    return this.service.history(req.user.userId, id);
  }
}
