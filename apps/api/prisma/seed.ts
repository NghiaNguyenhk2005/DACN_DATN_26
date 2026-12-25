import { PrismaPg } from "@prisma/adapter-pg";
import { categories } from "@farmery/mock-data";
import type { Schema } from "@farmery/contract";
import { syncSequence } from "../src/core/prisma";
import { PrismaClient } from "../src/generated/prisma/client";
import { backfillDemoProducts, seedDemoCatalog } from "../src/modules/catalog/prisma-demo-catalog";
import { DEMO_ADDRESS } from "../src/modules/identity/in-memory-address.repository";
import { loadtestBuyerAccounts } from "../src/modules/identity/loadtest-accounts";
import { SEED_ACCOUNTS } from "../src/modules/identity/seed-accounts";
import { seedDemoPurchaseOrders } from "../src/modules/procurement/prisma-demo-purchase-orders";
import { seedDemoSuppliers } from "../src/modules/supplier/prisma-demo-suppliers";

// Nạp danh mục và tài khoản mẫu vào PostgreSQL; chạy lại nhiều lần không nhân đôi. Chạy qua: pnpm db:seed.
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "postgresql://farmery:farmery@localhost:5433/farmery" }),
});

async function seedCategories(nodes: Schema<"Category">[], parentId: bigint | null = null): Promise<void> {
  for (const node of nodes) {
    const id = BigInt(node.id);
    await prisma.category.upsert({
      where: { id },
      create: { id, parentId, name: node.name, isLeaf: node.isLeaf },
      update: { parentId, name: node.name, isLeaf: node.isLeaf },
    });
    await seedCategories(node.children, id);
  }
}

async function seedAccounts(): Promise<void> {
  const now = new Date();
  for (const a of [...SEED_ACCOUNTS, ...loadtestBuyerAccounts(Number(process.env.LOADTEST_BUYERS ?? 0))]) {
    const id = BigInt(a.id);
    const data = { fullName: a.displayName, email: a.emails[0] ?? null, phone: a.phone, status: "active" as const };
    await prisma.user.upsert({ where: { id }, create: { id, ...data, emailVerifiedAt: now }, update: data });
    for (const role of a.roles) {
      await prisma.userRole.upsert({
        where: { userId_role: { userId: id, role } },
        create: { userId: id, role },
        update: {},
      });
    }
  }
}

async function main(): Promise<void> {
  await seedCategories(categories);
  await seedAccounts();
  if (process.env.DEMO_MODE !== "false") {
    await prisma.$transaction(async (tx) => {
      await seedDemoSuppliers(tx);
      await seedDemoCatalog(tx);
      await backfillDemoProducts(tx);
      await seedDemoPurchaseOrders(tx);
    }, { maxWait: 15_000, timeout: 60_000 });
    const userId = BigInt(DEMO_ADDRESS.userId);
    if (!await prisma.address.count({ where: { userId } })) {
      await prisma.address.create({ data: { ...DEMO_ADDRESS.input, userId } });
    }
  }
  await syncSequence(prisma, "catalog.categories");
  await syncSequence(prisma, "identity.users");
  const [c, u] = await Promise.all([prisma.category.count(), prisma.user.count()]);
  console.log(`Seed xong: ${c} danh mục, ${u} tài khoản.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
