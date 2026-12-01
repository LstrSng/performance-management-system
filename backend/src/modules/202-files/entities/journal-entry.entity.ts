import { Column, Entity, PrimaryColumn } from 'typeorm';

/** One journal entry. The code only inserts: an entry is never edited or deleted. */
@Entity({ name: 'journal_entries', schema: 'pms' })
export class JournalEntry {
  @PrimaryColumn({ name: 'entry_id', type: 'uuid' })
  entryId: string;

  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId: string;

  @Column({ name: 'author_id', type: 'uuid' })
  authorId: string;

  @Column({ type: 'text' })
  company: string;

  /** A calendar date, "YYYY-MM-DD". */
  @Column({ name: 'entry_date', type: 'date' })
  entryDate: string;

  @Column({ name: 'entry_type', type: 'text' })
  entryType: string;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'cycle_id', type: 'uuid', nullable: true })
  cycleId: string | null;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;
}
