import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { LookupController } from "./controllers/lookups.controller.js";
import { LookupService } from "./services/lookup.service.js";
import { EmployeeModule } from "../employees/employees.module.js";
import { EmployeeDomain } from "../employees/entities/employee-domain.entity.js";
import { AdminRoleGuard } from "../employees/guards/admin-role.guard.js";
import { User } from "../auth/entities/user.entity.js";
import { UserRole } from "../auth/entities/user-role.entity.js";

@Module({
  imports: [EmployeeModule, TypeOrmModule.forFeature([EmployeeDomain, User, UserRole])],
  controllers: [LookupController],
  providers: [LookupService, AdminRoleGuard],
})
export class LookupsModule {}
