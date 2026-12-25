import { HttpStatus, Injectable } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { Clock } from "../../core/clock";
import { ProblemException } from "../../core/problem";
import { AccountRepository, type Account, type AccountFilter, type LockChange } from "./account.repository";

export interface AccountPage {
  items: Schema<"AccountAdmin">[];
  nextCursor: string | null;
}

/** Quản trị viên tìm, tạm khóa và mở khóa tài khoản (FR10.1). */
@Injectable()
export class AccountAdminService {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly clock: Clock,
  ) {}

  async list(filter: AccountFilter): Promise<AccountPage> {
    const rows = await this.accounts.search({ ...filter, limit: filter.limit + 1 });
    return {
      items: await Promise.all(rows.slice(0, filter.limit).map((account) => this.toAdmin(account))),
      nextCursor: rows.length > filter.limit ? String(filter.offset + filter.limit) : null,
    };
  }

  async lock(actorId: string, userId: string, reason: string): Promise<Schema<"AccountAdmin">> {
    if (actorId === userId) {
      throw new ProblemException(HttpStatus.UNPROCESSABLE_ENTITY, "CANNOT_LOCK_SELF", "Không thể tự khóa tài khoản của mình");
    }
    return this.change(actorId, userId, "lock", reason, "ACCOUNT_ALREADY_LOCKED", "Tài khoản đã bị khóa trước đó");
  }

  unlock(actorId: string, userId: string, reason: string): Promise<Schema<"AccountAdmin">> {
    return this.change(actorId, userId, "unlock", reason, "ACCOUNT_NOT_LOCKED", "Tài khoản đang hoạt động, không cần mở khóa");
  }

  private async change(
    actorId: string, userId: string, action: LockChange["action"], rawReason: string, conflictCode: string, conflict: string,
  ): Promise<Schema<"AccountAdmin">> {
    const reason = rawReason.trim();
    if (reason.length < 3) throw new ProblemException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Lý do cần ít nhất 3 ký tự");
    if (!(await this.accounts.findById(userId))) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy tài khoản");
    }
    if (!(await this.accounts.changeLock(userId, { action, reason, actorId, at: this.clock.now() }))) {
      throw new ProblemException(HttpStatus.CONFLICT, conflictCode, conflict);
    }
    return this.toAdmin((await this.accounts.findById(userId))!);
  }

  private async toAdmin(account: Account): Promise<Schema<"AccountAdmin">> {
    return {
      id: account.id,
      displayName: account.displayName,
      email: account.emails[0] ?? null,
      roles: account.roles,
      status: account.locked ? "locked" : "active",
      lock: account.locked ? await this.accounts.findLock(account.id) : null,
    };
  }
}
