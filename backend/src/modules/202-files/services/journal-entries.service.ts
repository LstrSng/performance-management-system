import { randomUUID } from 'node:crypto';
import { ForbiddenException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { CreateJournalEntryRequestDto } from '@pms/shared-types';
import { DataSource, In, type Repository } from 'typeorm';
import { writeAudit } from '../../../common/audit/write-audit.js';
import { User } from '../../auth/entities/user.entity.js';
import { EmployeeDomain } from '../../employees/entities/employee-domain.entity.js';
import { CompanyResolver } from '../../kpi-goals/services/company-resolver.service.js';
import { Cycle } from '../../review-cycles/entities/cycle.entity.js';
import { ManagerAssignment } from '../../review-cycles/entities/manager-assignment.entity.js';
import { JournalEntry } from '../entities/journal-entry.entity.js';
import { hrActorOf, scopeOf, type FileScope, type ScopeReaders } from './file-scope.js';

const NOT_FOUND = 'Journal entry not found.';
/** Nobody reads or writes the journal about themselves, HR included. */
const isAbout = (scope: Pick<FileScope, 'actorId'>, employeeId: string) => employeeId === scope.actorId;

/** Journal entries of the 202 Files module (PRD 11, Doc-002). HR adds them; nobody edits or deletes one. */
@Injectable()
export class JournalEntriesService {
  private readonly readers: ScopeReaders;

  constructor(
    @InjectRepository(JournalEntry) private readonly entries: Repository<JournalEntry>,
    @InjectRepository(EmployeeDomain) employees: Repository<EmployeeDomain>,
    @InjectRepository(ManagerAssignment) managers: Repository<ManagerAssignment>,
    @InjectRepository(User) users: Repository<User>,
    companies: CompanyResolver,
    private readonly dataSource: DataSource,
  ) {
    this.readers = { users, employees, managers, companies };
  }

  async list(userId: string, filter: { employeeId?: string }): Promise<JournalEntry[]> {
    const scope = await this.readerScope(userId);
    const allowed = scope.isAdmin ? null : [...scope.team];
    if (filter.employeeId && allowed && !allowed.includes(filter.employeeId)) return [];
    const employeeId = filter.employeeId ?? (allowed ? In(allowed) : undefined);
    const rows = await this.entries.find({
      where: { company: scope.company, ...(employeeId ? { employeeId } : {}) },
      order: { createdAt: 'DESC' },
    });
    return rows.filter((row) => !isAbout(scope, row.employeeId));
  }

  async get(userId: string, entryId: string): Promise<JournalEntry> {
    const scope = await this.readerScope(userId);
    const entry = await this.entries.findOne({ where: { entryId, company: scope.company } });
    if (!entry || isAbout(scope, entry.employeeId) || (!scope.isAdmin && !scope.team.has(entry.employeeId))) {
      throw new NotFoundException(NOT_FOUND);
    }
    return entry;
  }

  async create(userId: string, body: CreateJournalEntryRequestDto): Promise<JournalEntry> {
    const { company, actorId } = await hrActorOf(this.readers, userId);
    if (body.employeeId === actorId) throw new ForbiddenException('You cannot add a journal entry about yourself. Ask another HR administrator.');
    return this.dataSource.transaction(async (manager) => {
      // A former employee keeps their record: only the company is checked, not the status.
      const person = await manager.getRepository(EmployeeDomain).findOne({ where: { guid: body.employeeId, company } });
      if (!person) throw new UnprocessableEntityException('Choose an employee of your company.');
      if (body.cycleId) {
        const cycle = await manager.getRepository(Cycle).findOne({ where: { cycleId: body.cycleId, company } });
        if (!cycle) throw new UnprocessableEntityException('Choose a review cycle of your company.');
      }
      const entries = manager.getRepository(JournalEntry);
      const entry = entries.create({ ...body, entryId: randomUUID(), authorId: actorId, company, createdAt: new Date() });
      await entries.save(entry);
      await writeAudit(manager, {
        entityType: 'journal_entry',
        entityId: entry.entryId,
        action: 'created',
        actorId,
        beforeJson: null,
        afterJson: { employeeId: entry.employeeId, entryType: entry.entryType, title: entry.title },
      });
      return entry;
    });
  }

  /** HR, or a manager of a team. An employee never reads a journal, not even their own. */
  private async readerScope(userId: string): Promise<FileScope> {
    const scope = await scopeOf(this.readers, userId);
    if (!scope.isAdmin && scope.team.size === 0) throw new ForbiddenException('Only HR and managers read journal entries.');
    return scope;
  }
}
