import { Column, Entity, PrimaryColumn } from 'typeorm';

/** The first time an employee opened an issued notice (Doc-004). One row per notice and employee. */
@Entity({ name: 'nte_read_receipts', schema: 'pms' })
export class NteReadReceipt {
  @PrimaryColumn({ name: 'receipt_id', type: 'uuid' })
  receiptId: string;

  @Column({ name: 'notice_id', type: 'uuid' })
  noticeId: string;

  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId: string;

  @Column({ name: 'opened_at', type: 'timestamptz' })
  openedAt: Date;
}
