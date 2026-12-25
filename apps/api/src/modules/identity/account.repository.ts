import type { Schema } from "@farmery/contract";
import type { LockState } from "../../core/session-gate";

export type RoleCode = Schema<"RoleCode">;

export interface Account {
  id: string;
  /** Email đầu tiên là email hiển thị; các email sau là bí danh cùng đăng nhập vào tài khoản này. */
  emails: string[];
  displayName: string;
  phone: string | null;
  roles: RoleCode[];
  supplierId: string | null;
  /** FR7.1: đã từng từ chối nhận hàng COD thì không được chọn COD nữa. */
  refusedCod: boolean;
  totpSecretEnc?: string | null;
  /** Quản trị viên tạm khóa (FR10.1); khác với chặn tạm do nhập sai mã nhiều lần. */
  locked?: boolean;
}

export interface AccountLock {
  reason: string;
  lockedAt: string;
  lockedBy: string;
}

export interface AccountFilter {
  q?: string;
  status?: Schema<"AccountStatus">;
  offset: number;
  limit: number;
}

export interface LockChange {
  action: "lock" | "unlock";
  reason: string;
  actorId: string;
  at: Date;
}

export abstract class AccountRepository {
  abstract findByEmail(email: string): Promise<Account | null>;
  abstract findById(id: string): Promise<Account | null>;
  abstract findIdsByRole(role: RoleCode): Promise<string[]>;
  abstract findIdsBySupplier(supplierId: string): Promise<string[]>;
  abstract register(email: string, displayName: string, verifiedAt: Date): Promise<Account | null>;
  abstract enableTotp(id: string, encryptedSecret: string, step: bigint): Promise<boolean>;
  abstract consumeTotp(id: string, step: bigint): Promise<boolean>;
  abstract disableTotp(id: string): Promise<boolean>;
  abstract lockState(id: string): Promise<LockState>;
  /** Lần khóa đang có hiệu lực; null khi tài khoản không bị khóa. */
  abstract findLock(id: string): Promise<AccountLock | null>;
  /** Đổi trạng thái và ghi một dòng lịch sử; false khi tài khoản đã ở trạng thái đích. */
  abstract changeLock(id: string, change: LockChange): Promise<boolean>;
  abstract search(filter: AccountFilter): Promise<Account[]>;
}
