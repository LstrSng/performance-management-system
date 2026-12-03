import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditEvent } from '../../common/entities/audit-event.entity.js';
import { Notification } from '../202-files/entities/notification.entity.js';
import { User } from '../auth/entities/user.entity.js';
import { EmployeeDomain } from '../employees/entities/employee-domain.entity.js';
import { KpiGoalsModule } from '../kpi-goals/kpi-goals.module.js';
import { CycleParticipant } from '../review-cycles/entities/cycle-participant.entity.js';
import { Cycle } from '../review-cycles/entities/cycle.entity.js';
import { EvaluationSnapshot } from '../review-cycles/entities/evaluation-snapshot.entity.js';
import { ManagerAssignment } from '../review-cycles/entities/manager-assignment.entity.js';
import { PipPlansController } from './controllers/pip-plans.controller.js';
import { PipSourcesController } from './controllers/pip-sources.controller.js';
import { PipWeeksController } from './controllers/pip-weeks.controller.js';
import { PipPlan } from './entities/pip-plan.entity.js';
import { PipSource } from './entities/pip-source.entity.js';
import { PipWeekAssessment } from './entities/pip-week-assessment.entity.js';
import { PipWeekUpdate } from './entities/pip-week-update.entity.js';
import { PipWeek } from './entities/pip-week.entity.js';
import { PipOutcomesService } from './services/pip-outcomes.service.js';
import { PipPlanningService } from './services/pip-planning.service.js';
import { PipPlansService } from './services/pip-plans.service.js';
import { PipProgressService } from './services/pip-progress.service.js';

/** Performance improvement plans (PRD section 12). */
@Module({
  imports: [
    // CompanyResolver: the company and the actor come from the account, never from the request.
    KpiGoalsModule,
    // The entities of the other modules are read only here, and every query filters by company.
    TypeOrmModule.forFeature([
      PipPlan,
      PipSource,
      PipWeek,
      PipWeekUpdate,
      PipWeekAssessment,
      Notification,
      AuditEvent,
      User,
      EmployeeDomain,
      ManagerAssignment,
      Cycle,
      CycleParticipant,
      EvaluationSnapshot,
    ]),
  ],
  controllers: [PipPlansController, PipWeeksController, PipSourcesController],
  providers: [PipPlansService, PipPlanningService, PipProgressService, PipOutcomesService],
})
export class PipModule {}
