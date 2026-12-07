import { Controller, Get, Param, ParseEnumPipe, Request, UseGuards } from "@nestjs/common";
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
import { AdminRoleGuard } from "../../employees/guards/admin-role.guard.js";
import { EmployeeService } from "../../employees/services/employee.service.js";
import type { AuthedUser } from "../../employees/types/authed-user.types.js";
import { LookupService } from "../services/lookup.service.js";
import { LOOKUP_TYPES, type LookupOption, type LookupType } from "../types/lookup-type.enum.js";

/** Pick lists for the employee form and filters. Admin (HR) only. */
@ApiTags("Lookups")
@Controller("lookups")
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class LookupController {
  constructor(
    private readonly lookups: LookupService,
    private readonly employees: EmployeeService,
  ) {}

  @Get(":type")
  @ApiOperation({ summary: "list the values of one lookup in the admin's company (admin only)" })
  @ApiParam({ name: "type", enum: LOOKUP_TYPES })
  @ApiOkResponse({
    description: "The choices: column values A to Z, or the roles in id order",
    schema: {
      type: "array",
      items: { type: "object", properties: { value: { type: "string" }, label: { type: "string" } } },
    },
  })
  @ApiBadRequestResponse({ description: "Unknown lookup type", type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: "Forbidden: admin role required", type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: "Unauthorized", type: ApiErrorResponseDto })
  async list(
    @Request() request: { user: AuthedUser },
    @Param("type", new ParseEnumPipe(LOOKUP_TYPES)) type: LookupType,
  ): Promise<LookupOption[]> {
    const { company } = await this.employees.accessScope(request.user.userId);
    return this.lookups.list(type, company);
  }
}