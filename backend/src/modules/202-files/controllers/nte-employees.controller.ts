import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponseDto } from '../../../common/dtos/api-response.dto.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import type { AuthedUser } from '../../employees/types/authed-user.types.js';
import { NteNoticesService } from '../services/nte-notices.service.js';

/** The employee masterlist of 202 Files. HR sees the company, a manager the current team; the service refuses anyone else. */
@ApiTags('202 Files')
@Controller('nte-employees')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NteEmployeesController {
  constructor(private readonly service: NteNoticesService) {}

  @Get()
  @ApiOperation({ summary: 'the employees with the count of their active and past notices' })
  @ApiOkResponse({ description: 'one row per employee that you may see' })
  @ApiForbiddenResponse({ description: 'neither HR nor a manager of a team', type: ApiErrorResponseDto })
  list(@Req() req: { user: AuthedUser }) {
    return this.service.listEmployees(req.user.userId);
  }
}
