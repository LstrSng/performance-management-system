import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EmployeeController } from "./controllers/employees.controller.js";
import { EmployeeService } from "./services/employee.service.js";
import { AdminRoleGuard } from "./guards/admin-role.guard.js";
import { EmployeeDomain } from "./entities/employee-domain.entity.js";
import { User } from "../auth/entities/user.entity.js";
import { UserRole } from "../auth/entities/user-role.entity.js";

@Module({
  imports: [TypeOrmModule.forFeature([EmployeeDomain, User, UserRole])],
  controllers: [EmployeeController],
  providers: [EmployeeService, AdminRoleGuard],
  exports: [EmployeeService],
})
export class EmployeeModule {}
