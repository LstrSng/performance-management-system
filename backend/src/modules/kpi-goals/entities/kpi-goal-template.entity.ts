import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity({ name: 'kpi_goal_templates', schema: 'pms' })
export class KpiGoalTemplate {
  @ApiProperty()
  @PrimaryColumn({ name: 'template_id', type: 'uuid' })
  templateId: string;

  @ApiProperty({ nullable: true })
  @Column({ name: 'position', type: 'text', nullable: true })
  position: string | null;

  @ApiProperty()
  @Column({ name: 'company', type: 'text' })
  company: string;

  @ApiProperty({ nullable: true })
  @Column({ type: 'text', nullable: true })
  name: string | null;

  @ApiProperty({ nullable: true })
  @Column({ type: 'text', nullable: true })
  description: string | null;

  @ApiProperty({ enum: ['draft', 'published'] })
  @Column({ type: 'text' })
  status: 'draft' | 'published';

  @ApiProperty()
  @Column({ name: 'current_version', type: 'integer', default: 0 })
  currentVersion: number;

  @ApiProperty({ nullable: true })
  @Column({ name: 'published_by', type: 'uuid', nullable: true })
  publishedBy: string | null;

  @ApiProperty({ nullable: true })
  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt: Date | null;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
