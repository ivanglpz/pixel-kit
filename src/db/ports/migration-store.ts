export interface AppliedMigration {
  readonly name: string;
  readonly appliedAt: Date;
}

export interface MigrationStore {
  listApplied(): Promise<readonly AppliedMigration[]>;
  recordApplied(name: string, appliedAt: Date): Promise<void>;
  acquireLock(owner: string, now: Date, ttlMs: number): Promise<boolean>;
  releaseLock(owner: string): Promise<void>;
}
