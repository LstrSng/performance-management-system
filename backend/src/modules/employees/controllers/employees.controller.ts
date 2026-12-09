import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  type PipeTransform,
  Post,
  Query,
  Request,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard.js";
import { ApiErrorResponseDto } from "../../../common/dtos/api-response.dto.js";
import { User } from "../../auth/entities/user.entity.js";
import { EmployeeService, withoutHrdotnetId, type EmployeeScope } from "../services/employee.service.js";
import { AdminRoleGuard } from "../guards/admin-role.guard.js";
import { CreateEmployeeDto, GUID_PATTERN } from "../dtos/create-employee.dto.js";
import { EmployeePageDto } from "../dtos/employee-page.dto.js";
import {
  DEFAULT_EMPLOYEE_PAGE_SIZE,
  LIST_ASSIGNMENT_STATUSES,
  listEmployeesQuerySchema,
  MAX_EMPLOYEE_PAGE_SIZE,
} from "../dtos/list-employees-query.dto.js";
import { UpdateEmployeeDto } from "../dtos/update-employee.dto.js";
import { CreateManagerAssignmentDto } from "../dtos/create-manager-assignment.dto.js";
import { EmployeeDomain } from "../entities/employee-domain.entity.js";
import type { AuthedUser } from "../types/authed-user.types.js";

/** The employee guid of a path, checked by shape only (see GUID_PATTERN), so seeded guids open too. */
export const parseGuid: PipeTransform<string, string> = {
  transform(value) {
    if (!GUID_PATTERN.test(value)) throw new BadRequestException("Validation failed (guid is expected)");
    return value;
  },
};

@ApiTags("Employees")
@Controller("employees")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class EmployeeController {
  constructor(
    private readonly employees: EmployeeService,
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  @Get()
  @ApiOperation({ summary: "list employee records by page" })
  @ApiQuery({ name: "page", required: false, schema: { type: "integer", minimum: 1, default: 1 } })
  @ApiQuery({
    name: "pageSize",
    required: false,
    schema: { type: "integer", minimum: 1, maximum: MAX_EMPLOYEE_PAGE_SIZE, default: DEFAULT_EMPLOYEE_PAGE_SIZE },
  })
  @ApiQuery({ name: "assignmentStatus", required: false, enum: LIST_ASSIGNMENT_STATUSES })
  @ApiOkResponse({
    description: "List of Employees",
    type: EmployeePageDto,
  })
  @ApiBadRequestResponse({ description: "Invalid pagination query", type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ description: "Forbidden: employees (USER) cannot browse the directory", type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: "Unauthorized", type: ApiErrorResponseDto })
  async findAll(@Request() request: { user: AuthedUser }, @Query() query: Record<string, unknown>) {
    const result = listEmployeesQuerySchema.safeParse(query);
    if (!result.success) {
      throw new BadRequestException(result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`));
    }
    return this.employees.findAll(result.data, await this.scopeOf(request));
  }

  @Get(":id")
  @ApiOperation({ summary: "get an employee by id (HR: own company; manager: current team)" })
  @ApiParam({ name: "id", format: "uuid", description: "The employee guid (UUID), not the numeric employee id" })
  @ApiOkResponse({
    description: "Employee Record",
    type: EmployeeDomain,
  })
  @ApiForbiddenResponse({
    description: "Forbidden: the account has no directory access (an employee outside the scope returns 404)",
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: "Employee Not Found",
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({ description: "Unauthorized", type: ApiErrorResponseDto })
  async getById(@Request() request: { user: AuthedUser }, @Param("id", parseGuid) employeeId: string) {
    const employee = await this.employees.findById(employeeId, await this.scopeOf(request));
    // userType is the role of the employee's account (pms.users), or null without an account.
    return {
      ...withoutHrdotnetId(employee),
      userType: await this.employees.userTypeOf(employee.id),
      performanceManager: await this.employees.performanceManagerOf(employee),
    };
  }

  @Post("create")
  @UseGuards(AdminRoleGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "create an employee record (admin only)" })
  @ApiOkResponse({
    description: "Employee Created",
    type: EmployeeDomain,
  })
  @ApiBadRequestResponse({ description: "Bad Request", type: ApiErrorResponseDto })
  @ApiConflictResponse({
    description: "Employee id, or company + code + email, already exists",
    type: ApiErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: "Forbidden: admin role required",
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({ description: "Unauthorized", type: ApiErrorResponseDto })
  async create(@Request() request: { user: AuthedUser }, @Body() dto: CreateEmployeeDto) {
    return this.employees.create(dto, await this.scopeOf(request));
  }

  @Post(":id/update")
  @UseGuards(AdminRoleGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "edit an employee record (partial update, admin only)" })
  @ApiParam({ name: "id", format: "uuid", description: "The employee guid (UUID), not the numeric employee id" })
  @ApiOkResponse({
    description: "Employee Updated",
    type: EmployeeDomain,
  })
  @ApiBadRequestResponse({ description: "Bad Request", type: ApiErrorResponseDto })
  @ApiConflictResponse({
    description: "Another employee already has this company + code + email",
    type: ApiErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: "Forbidden: admin role required",
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: "Employee Not Found",
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({ description: "Unauthorized", type: ApiErrorResponseDto })
  async update(
    @Request() request: { user: AuthedUser },
    @Param("id", parseGuid) employeeId: string,
    @Body() dto: UpdateEmployeeDto,
  ) {
    return this.employees.update(employeeId, dto, await this.scopeOf(request));
  }

  @Post("manager-assignments")
  @UseGuards(AdminRoleGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "assign a performance manager to employees (admin only)" })
  @ApiOkResponse({ description: "Assignments saved: applied when effective today, pending when later" })
  @ApiBadRequestResponse({
    description: "Invalid body, self-assignment, past date, inactive manager, or a reporting loop",
    type: ApiErrorResponseDto,
  })
  @ApiForbiddenResponse({ description: "Forbidden: admin role required", type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ description: "An employee is not in your company", type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ description: "Unauthorized", type: ApiErrorResponseDto })
  async assignManager(@Request() request: { user: AuthedUser }, @Body() dto: CreateManagerAssignmentDto) {
    return this.employees.assignManager(dto, await this.scopeOf(request));
  }

  @Get("me/profile")
  @ApiOperation({ summary: "get the employee record of the current logged in user" })
  @ApiOkResponse({
    description: "Current Employee Record",
    type: EmployeeDomain,
  })
  @ApiNotFoundResponse({
    description: "Employee Not Found",
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({ description: "Unauthorized", type: ApiErrorResponseDto })
  async getMyProfile(@Request() request: { user: AuthedUser }) {
    const user = await this.users.findOne({ where: { id: request.user.userId } });
    if (!user) {
      throw new NotFoundException("User not found");
    }
    return this.employees.findByUser(user);
  }

  private scopeOf(request: { user: AuthedUser }): Promise<EmployeeScope> {
    return this.employees.accessScope(request.user.userId);
  }
}
