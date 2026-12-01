import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditEvent } from '../../common/entities/audit-event.entity.js';
import { User } from '../auth/entities/user.entity.js';
import { EmployeeDomain } from '../employees/entities/employee-domain.entity.js';
import { EmployeeModule } from '../employees/employees.module.js';
import { AdminRoleGuard } from '../employees/guards/admin-role.guard.js';
import { KpiGoalsModule } from '../kpi-goals/kpi-goals.module.js';
import { Cycle } from '../review-cycles/entities/cycle.entity.js';
import { ManagerAssignment } from '../review-cycles/entities/manager-assignment.entity.js';
import { JournalEntriesController } from './controllers/journal-entries.controller.js';
import { NteEmployeesController } from './controllers/nte-employees.controller.js';
import { NteNoticesController } from './controllers/nte-notices.controller.js';
import { JournalEntry } from './entities/journal-entry.entity.js';
import { Notification } from './entities/notification.entity.js';
import { NteNotice } from './entities/nte-notice.entity.js';
import { NteReadReceipt } from './entities/nte-read-receipt.entity.js';
import { JournalEntriesService } from './services/journal-entries.service.js';
import { NteNoticesService } from './services/nte-notices.service.js';

/** 202 Files: journal entries and notices to explain (PRD section 11). */
@Module({
  imports: [
    EmployeeModule,
    // CompanyResolver: the company and the actor come from the account, never from the request.
    KpiGoalsModule,
    // The entities of the other modules are read only here, and every query filters by company.
    TypeOrmModule.forFeature([
      NteNotice,
      NteReadReceipt,
      JournalEntry,
      Notification,
      AuditEvent,
      User,
      EmployeeDomain,
      ManagerAssignment,
      Cycle,
    ]),
  ],
  controllers: [NteNoticesController, NteEmployeesController, JournalEntriesController],
  providers: [NteNoticesService, JournalEntriesService, AdminRoleGuard],
})
export class EmployeeFilesModule {}
