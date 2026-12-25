import { Inject, Injectable } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../core/app-config";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import type { LockState } from "../../core/session-gate";
import { AccountRepository, type Account, type AccountFilter, type AccountLock, type LockChange, type RoleCode } from "./account.repository";
import { loadtestBuyerAccounts } from "./loadtest-accounts";
import { SEED_ACCOUNTS } from "./seed-accounts";

@Injectable()
export class InMemoryAccountRepository extends AccountRepository implements Resettable {
  private readonly initial: Account[];
  private accounts: Account[];
  private nextId = 1000;
  private totpSteps = new Map<string, bigint>();
  private lockHistory = new Map<string, LockChange[]>();

  constructor(registry: DemoResetRegistry, @Inject(APP_CONFIG) config: AppConfig) {
    super();
    this.initial = [...SEED_ACCOUNTS, ...loadtestBuyerAccounts(config.loadtestBuyers)];
    this.accounts = structuredClone(this.initial);
    registry.register(this);
  }

  reset(): void {
    this.accounts = structuredClone(this.initial);
    this.nextId = 1000;
    this.totpSteps.clear();
    this.lockHistory.clear();
  }

  async findByEmail(email: string): Promise<Account | null> {
    const key = email.trim().toLowerCase();
    const found = this.accounts.find((a) => a.emails.some((e) => e.toLowerCase() === key));
    return found ? structuredClone(found) : null;
  }

  async findById(id: string): Promise<Account | null> {
    const found = this.accounts.find((a) => a.id === id);
    return found ? structuredClone(found) : null;
  }

  async findIdsByRole(role: RoleCode): Promise<string[]> {
    return this.accounts.filter((a) => a.roles.includes(role)).map((a) => a.id);
  }

  async findIdsBySupplier(supplierId: string): Promise<string[]> {
    return this.accounts.filter((a) => a.supplierId === supplierId).map((a) => a.id);
  }

  async register(email: string, displayName: string): Promise<Account | null> {
    if (this.accounts.some((account) => account.emails.includes(email))) return null;
    const account: Account = {
      id: String(this.nextId++), emails: [email], displayName, phone: null,
      roles: ["buyer_retail"], supplierId: null, refusedCod: false,
    };
    this.accounts.push(account);
    return structuredClone(account);
  }

  async enableTotp(id: string, encryptedSecret: string, step: bigint): Promise<boolean> {
    const account = this.accounts.find((candidate) => candidate.id === id);
    if (!account || account.totpSecretEnc) return false;
    account.totpSecretEnc = encryptedSecret;
    this.totpSteps.set(id, step);
    return true;
  }

  async disableTotp(id: string): Promise<boolean> {
    const account = this.accounts.find((candidate) => candidate.id === id);
    if (!account?.totpSecretEnc) return false;
    account.totpSecretEnc = null;
    this.totpSteps.delete(id);
    return true;
  }

  async consumeTotp(id: string, step: bigint): Promise<boolean> {
    const last = this.totpSteps.get(id);
    if (last === undefined || step <= last) return false;
    this.totpSteps.set(id, step);
    return true;
  }

  async lockState(id: string): Promise<LockState> {
    return {
      locked: this.accounts.find((a) => a.id === id)?.locked ?? false,
      lockCount: (this.lockHistory.get(id) ?? []).filter((c) => c.action === "lock").length,
    };
  }

  async findLock(id: string): Promise<AccountLock | null> {
    if (!(await this.lockState(id)).locked) return null;
    const last = this.lockHistory.get(id)?.at(-1);
    if (!last) return null;
    const actor = this.accounts.find((a) => a.id === last.actorId);
    return { reason: last.reason, lockedAt: last.at.toISOString(), lockedBy: actor?.displayName ?? "" };
  }

  async changeLock(id: string, change: LockChange): Promise<boolean> {
    const account = this.accounts.find((a) => a.id === id);
    const locking = change.action === "lock";
    if (!account || (account.locked ?? false) === locking) return false;
    account.locked = locking;
    this.lockHistory.set(id, [...(this.lockHistory.get(id) ?? []), change]);
    return true;
  }

  async search({ q, status, offset, limit }: AccountFilter): Promise<Account[]> {
    const key = q?.trim().toLowerCase();
    return this.accounts
      .filter((a) => !status || (a.locked ?? false) === (status === "locked"))
      .filter((a) => !key || [a.displayName, a.emails[0] ?? ""].some((text) => text.toLowerCase().includes(key)))
      .sort((a, b) => Number(a.id) - Number(b.id))
      .slice(offset, offset + limit)
      .map((a) => structuredClone(a));
  }
}
