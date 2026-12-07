import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { createJournalEntryRequestSchema, fileListQuerySchema } from '@pms/shared-types';
import { ApiErrorResponseDto } from '../../../common/dtos/api-response.dto.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { ParseGuidPipe } from '../../../common/pipes/parse-guid.pipe.js';
import { AdminRoleGuard } from '../../employees/guards/admin-role.guard.js';
import type { AuthedUser } from '../../employees/types/authed-user.types.js';
import { parsed } from '../../review-cycles/controllers/parsed-input.js';
import { JournalEntriesService } from '../services/journal-entries.service.js';

interface AuthedRequest {
  user: AuthedUser;
}

/** Journal entries (Doc-002). HR adds them; HR and managers read them; an entry is never edited or deleted. */
@ApiTags('202 Files')
@Controller('journal-entries')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Unauthorized', type: ApiErrorResponseDto })
@ApiForbiddenResponse({ description: 'an employee, who reads no journal', type: ApiErrorResponseDto })
export class JournalEntriesController {
  constructor(private readonly service: JournalEntriesService) {}

  @Get()
  @ApiOperation({ summary: 'list the journal entries of the company (HR) or of your team (manager)' })
  @ApiQuery({ name: 'employeeId', required: false })
  @ApiOkResponse({ description: 'newest first' })
  @ApiBadRequestResponse({ description: 'a bad or unknown query key', type: ApiErrorResponseDto })
  list(@Query() query: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.service.list(req.user.userId, parsed(fileListQuerySchema, query, 'query'));
  }

  @Get(':id')
  @ApiOperation({ summary: 'get one journal entry' })
  @ApiNotFoundResponse({ description: 'no entry that you may see', type: ApiErrorResponseDto })
  get(@Param('id', ParseGuidPipe) id: string, @Req() req: AuthedRequest) {
    return this.service.get(req.user.userId, id);
  }

  @Post()
  @UseGuards(AdminRoleGuard)
  @ApiOperation({ summary: 'add a journal entry (HR)' })
  @ApiUnprocessableEntityResponse({ description: 'an employee or a cycle of another company', type: ApiErrorResponseDto })
  create(@Body() body: Record<string, unknown>, @Req() req: AuthedRequest) {
    return this.service.create(req.user.userId, parsed(createJournalEntryRequestSchema, body, 'body'));
  }
}
