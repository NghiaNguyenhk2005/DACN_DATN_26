import { PrismaPg } from "@prisma/adapter-pg";
import { categories, createSeed, products } from "@farmery/mock-data";
import type { Schema } from "@farmery/contract";
import { PrismaClient } from "../src/generated/prisma/client";
import { DEMO_ADDRESS } from "../src/modules/identity/in-memory-address.repository";
import { loadtestBuyerAccounts } from "../src/modules/identity/loadtest-accounts";
import { SEED_ACCOUNTS } from "../src/modules/identity/seed-accounts";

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

// Id nạp tường minh nên phải đẩy sequence lên trên id lớn nhất, nếu không INSERT sau đó đụng khóa chính.
async function syncSequence(table: string): Promise<void> {
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1))`,
  );
}

async function seedRetailCatalog(): Promise<void> {
  const { batches } = createSeed();
  for (const p of products) {
    const id = BigInt(p.id);
    await prisma.product.upsert({
      where: { id }, update: {}, create: {
        id, supplierId: BigInt(p.supplier.id), categoryId: BigInt(p.categoryId), name: p.name,
        description: p.description, unit: p.unit, referenceRetailPrice: p.listing?.unitPrice,
        status: "approved",
      },
    });
    if (p.listing) {
      const listingId = BigInt(p.listing.id);
      await prisma.listing.upsert({
        where: { id: listingId }, update: {}, create: {
          id: listingId, productId: id, saleUnit: p.listing.saleUnit, unitPrice: p.listing.unitPrice,
          status: "active", pricedBy: 301n,
        },
      });
    }
  }
  for (const b of batches) {
    const id = BigInt(b.id);
    await prisma.batch.upsert({
      where: { id }, update: {}, create: {
        id, productId: BigInt(b.productId), batchCode: b.batchCode, harvestDate: new Date(b.harvestDate),
        bestBefore: new Date(b.bestBefore), declaredQuantity: b.declaredQuantity,
        qrToken: b.traceCode ?? `unpublished-${b.id}`, status: b.status,
      },
    });
  }
  for (const table of ["catalog.products", "catalog.batches", "retail.listings"]) await syncSequence(table);
}

async function main(): Promise<void> {
  await seedCategories(categories);
  await seedAccounts();
  if (process.env.DEMO_MODE !== "false") {
    await seedRetailCatalog();
    const userId = BigInt(DEMO_ADDRESS.userId);
    if (!await prisma.address.count({ where: { userId } })) {
      await prisma.address.create({ data: { ...DEMO_ADDRESS.input, userId } });
    }
  }
  await syncSequence("catalog.categories");
  await syncSequence("identity.users");
  const [c, u] = await Promise.all([prisma.category.count(), prisma.user.count()]);
  console.log(`Seed xong: ${c} danh mục, ${u} tài khoản.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
