import { Inject, Injectable } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../core/app-config";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { PRISMA_CLIENT, currentPrisma, toDbId, type PrismaClient } from "../../core/prisma";
import type { AccountStatus } from "../../generated/prisma/enums";
import type { LockState } from "../../core/session-gate";
import { AccountRepository, type Account, type AccountFilter, type AccountLock, type LockChange, type RoleCode } from "./account.repository";
import { SEED_ACCOUNTS } from "./seed-accounts";

const activeRoles = { where: { revokedAt: null } };
/** Tài khoản bị khóa vẫn đọc được để báo đúng lý do; chờ xác minh và đã đóng thì coi như không có. */
const usable = { in: ["active", "locked"] as AccountStatus[] };

@Injectable()
export class PrismaAccountRepository extends AccountRepository implements Resettable {
  constructor(
    @Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    registry: DemoResetRegistry,
  ) {
    super();
    registry.register(this);
  }

  async reset(): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.accountLockEvent.deleteMany(),
      this.prisma.user.updateMany({ where: { status: "locked" }, data: { status: "active" } }),
    ]);
  }

  async findByEmail(email: string): Promise<Account | null> {
    const row = await this.prisma.user.findFirst({
      where: { email, status: usable },
      include: { userRoles: activeRoles },
    });
    if (row) return this.toAccount(row);
    if (!this.config.demoMode) return null;
    const demoAccount = SEED_ACCOUNTS.find((candidate) => candidate.emails.slice(1).includes(email));
    return demoAccount ? this.findById(demoAccount.id) : null;
  }

  async findById(id: string): Promise<Account | null> {
    if (!/^[0-9]{1,18}$/.test(id)) return null;
    const row = await currentPrisma(this.prisma).user.findFirst({
      where: { id: BigInt(id), status: usable },
      include: { userRoles: activeRoles },
    });
    return row ? this.toAccount(row) : null;
  }

  async findIdsByRole(role: RoleCode): Promise<string[]> {
    const rows = await this.prisma.userRole.findMany({ where: { role, revokedAt: null }, select: { userId: true } });
    return rows.map((r) => r.userId.toString());
  }

  async findIdsBySupplier(supplierId: string): Promise<string[]> {
    if (!/^[0-9]{1,18}$/.test(supplierId)) return [];
    const row = await this.prisma.supplier.findUnique({ where: { id: BigInt(supplierId) }, select: { userId: true } });
    return row?.userId ? [row.userId.toString()] : [];
  }

  async register(email: string, displayName: string, verifiedAt: Date): Promise<Account | null> {
    return this.prisma.$transaction(async (tx) => {
      const inserted = await tx.user.createMany({
        data: { email, fullName: displayName, emailVerifiedAt: verifiedAt, status: "active" },
        skipDuplicates: true,
      });
      if (!inserted.count) return null;
      const row = await tx.user.findUniqueOrThrow({ where: { email } });
      const role = await tx.userRole.create({ data: { userId: row.id, role: "buyer_retail" } });
      return this.toAccount({ ...row, userRoles: [role] });
    });
  }

  async enableTotp(id: string, encryptedSecret: string, step: bigint): Promise<boolean> {
    const updated = await this.prisma.user.updateMany({
      where: { id: BigInt(id), status: "active", totpSecretEnc: null },
      data: { totpSecretEnc: encryptedSecret, totpLastStep: step },
    });
    return updated.count === 1;
  }

  async disableTotp(id: string): Promise<boolean> {
    const updated = await this.prisma.user.updateMany({
      where: { id: BigInt(id), totpSecretEnc: { not: null } },
      data: { totpSecretEnc: null, totpLastStep: null },
    });
    return updated.count === 1;
  }

  async consumeTotp(id: string, step: bigint): Promise<boolean> {
    const updated = await this.prisma.user.updateMany({
      where: {
        id: BigInt(id), status: "active", totpSecretEnc: { not: null },
        OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }],
      },
      data: { totpLastStep: step },
    });
    return updated.count === 1;
  }

  async lockState(id: string): Promise<LockState> {
    const userId = toDbId(id);
    const row = userId === null ? null : await this.prisma.user.findUnique({
      where: { id: userId }, select: { status: true, _count: { select: { lockEvents: { where: { action: "lock" } } } } },
    });
    return { locked: row?.status === "locked", lockCount: row?._count.lockEvents ?? 0 };
  }

  async findLock(id: string): Promise<AccountLock | null> {
    const userId = toDbId(id);
    if (userId === null || !(await this.lockState(id)).locked) return null;
    const last = await this.prisma.accountLockEvent.findFirst({
      where: { userId, action: "lock" }, orderBy: { id: "desc" }, include: { actor: { select: { fullName: true } } },
    });
    return last ? { reason: last.reason, lockedAt: last.createdAt.toISOString(), lockedBy: last.actor.fullName } : null;
  }

  changeLock(id: string, { action, reason, actorId, at }: LockChange): Promise<boolean> {
    const [from, to]: AccountStatus[] = action === "lock" ? ["active", "locked"] : ["locked", "active"];
    return this.prisma.$transaction(async (tx) => {
      const changed = await tx.user.updateMany({ where: { id: BigInt(id), status: from }, data: { status: to } });
      if (!changed.count) return false;
      await tx.accountLockEvent.create({ data: { userId: BigInt(id), action, reason, actorUserId: BigInt(actorId), createdAt: at } });
      return true;
    });
  }

  async search({ q, status, offset, limit }: AccountFilter): Promise<Account[]> {
    const contains = q?.trim();
    const rows = await this.prisma.user.findMany({
      where: {
        status: status ?? usable,
        ...(contains ? { OR: [
          { fullName: { contains, mode: "insensitive" as const } }, { email: { contains, mode: "insensitive" as const } },
        ] } : {}),
      },
      include: { userRoles: activeRoles }, orderBy: { id: "asc" }, skip: offset, take: limit,
    });
    return Promise.all(rows.map((row) => this.toAccount(row)));
  }

  private async toAccount(row: {
    id: bigint;
    fullName: string;
    email: string | null;
    phone: string | null;
    totpSecretEnc: string | null;
    status: AccountStatus;
    userRoles: { role: RoleCode }[];
  }): Promise<Account> {
    const id = row.id.toString();
    const roles = row.userRoles.map(({ role }) => role);
    const demoAccount = this.config.demoMode ? SEED_ACCOUNTS.find((account) => account.id === id) : undefined;
    const supplier = roles.includes("seller")
      ? await currentPrisma(this.prisma).supplier.findUnique({ where: { userId: row.id }, select: { id: true } })
      : null;
    return {
      id,
      emails: row.email ? [row.email] : [],
      displayName: row.fullName,
      phone: row.phone,
      roles,
      supplierId: supplier?.id.toString() ?? demoAccount?.supplierId ?? null,
      refusedCod: demoAccount?.refusedCod ?? false,
      totpSecretEnc: row.totpSecretEnc,
      locked: row.status === "locked",
    };
  }
}
