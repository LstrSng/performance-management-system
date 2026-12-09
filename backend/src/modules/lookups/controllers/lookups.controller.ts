import { Controller, ForbiddenException, Get, Param, ParseEnumPipe, Request, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard.js";
import { ApiErrorResponseDto } from "../../../common/dtos/api-response.dto.js";
import { EmployeeService } from "../../employees/services/employee.service.js";
import type { AuthedUser } from "../../employees/types/authed-user.types.js";
import { LookupService } from "../services/lookup.service.js";
import { LOOKUP_TYPES, MANAGER_LOOKUPS, type LookupOption, type LookupType } from "../types/lookup-type.enum.js";

/**
 * Pick lists for the employee form and filters. Admin (HR) for every list; a manager
 * for departments and positions of their own team. The role check lives in each
 * route, so a new route must add its own.
 */
@ApiTags("Lookups")
@Controller("lookups")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class LookupController {
  constructor(
    private readonly lookups: LookupService,
    private readonly employees: EmployeeService,
  ) {}

  @Get(":type")
  @ApiOperation({
    summary: "list the values of one lookup in the caller's company (admin; a manager gets departments and positions of their own team)",
  })
  @ApiParam({ name: "type", enum: LOOKUP_TYPES })
  @ApiOkResponse({
    description: "The choices: column values A to Z, or the roles in id order",
    schema: {
      type: "array",
      items: { type: "object", properties: { value: { type: "string" }, label: { type: "string" } } },
    },
  })
  @ApiBadRequestResponse({ description: "Unknown lookup type", type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: "Forbidden: no directory access, or a manager asking for an admin-only list", type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: "Unauthorized", type: ApiErrorResponseDto })
  async list(
    @Request() request: { user: AuthedUser },
    @Param("type", new ParseEnumPipe(LOOKUP_TYPES)) type: LookupType,
  ): Promise<LookupOption[]> {
    // accessScope refuses an employee (USER); only an admin scope has no managerGuid.
    const scope = await this.employees.accessScope(request.user.userId);
    if (scope.managerGuid && !MANAGER_LOOKUPS.includes(type)) throw new ForbiddenException("Admin role required");
    return this.lookups.list(type, scope);
  }
}