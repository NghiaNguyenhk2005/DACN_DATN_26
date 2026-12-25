import { AsyncLocalStorage } from "node:async_hooks";
import { Inject, Injectable, type OnApplicationShutdown, type Provider } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../generated/prisma/client";
import { APP_CONFIG, type AppConfig } from "./app-config";

export const PRISMA_CLIENT = Symbol("PRISMA_CLIENT");
export { PrismaClient };

const transactions = new AsyncLocalStorage<{ client: PrismaClient; tx: Prisma.TransactionClient }>();

function activeTransaction(client: PrismaClient): Prisma.TransactionClient | undefined {
  const scope = transactions.getStore();
  return scope?.client === client ? scope.tx : undefined;
}

export function currentPrisma(client: PrismaClient): Prisma.TransactionClient {
  return activeTransaction(client) ?? client;
}

/** Đang ở trong giao dịch thì không dùng chung lượt đọc với yêu cầu khác. */
export function insideTransaction(client: PrismaClient): boolean {
  return activeTransaction(client) !== undefined;
}

export function inPrismaTransaction<T>(
  client: PrismaClient,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
  options = { maxWait: 15_000, timeout: 30_000 },
): Promise<T> {
  const active = activeTransaction(client);
  if (active) return work(active);
  return client.$transaction((tx) => transactions.run({ client, tx }, () => work(tx)), options);
}

/** Id chuỗi của hợp đồng sang bigint; null khi không phải số nên không thể có bản ghi. */
export function toDbId(id: string): bigint | null {
  return /^[0-9]{1,18}$/.test(id) ? BigInt(id) : null;
}

/** Cập nhật bản ghi không tồn tại (P2025) thì trả null; lỗi khác ném tiếp để không bị hiểu nhầm là 404. */
export async function nullIfMissing<T>(work: Promise<T>): Promise<T | null> {
  try {
    return await work;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return null;
    throw error;
  }
}

/** Đẩy sequence lên ít nhất bằng id lớn nhất, vì dữ liệu mẫu ghi id tường minh. Không bao giờ lùi. */
export async function syncSequence(client: Prisma.TransactionClient, table: string): Promise<void> {
  const seq = `pg_get_serial_sequence('${table}', 'id')::regclass`;
  await client.$executeRawUnsafe(
    `SELECT setval(${seq}, GREATEST((SELECT MAX(id) FROM ${table}), pg_sequence_last_value(${seq}), 1))`,
  );
}

// Client Prisma dùng chung; chỉ tạo khi có kho nào dùng Prisma (null ở chế độ bộ nhớ), kết nối mở ở truy vấn đầu tiên.
@Injectable()
class PrismaShutdown implements OnApplicationShutdown {
  constructor(@Inject(PRISMA_CLIENT) private readonly client: PrismaClient | null) {}

  async onApplicationShutdown(): Promise<void> {
    await this.client?.$disconnect();
  }
}

export const prismaProviders: Provider[] = [
  {
    provide: PRISMA_CLIENT,
    inject: [APP_CONFIG],
    useFactory: (config: AppConfig): PrismaClient | null =>
      (config.storage === "prisma" || config.inventoryStorage === "prisma") && config.databaseUrl
        ? new PrismaClient({ adapter: new PrismaPg({ connectionString: config.databaseUrl }) })
        : null,
  },
  PrismaShutdown,
];
