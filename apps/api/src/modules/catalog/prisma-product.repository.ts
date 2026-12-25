import { Inject, Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { PRISMA_CLIENT, currentPrisma, inPrismaTransaction, insideTransaction, nullIfMissing, toDbId, type PrismaClient } from "../../core/prisma";
import { SharedRead } from "../../core/shared-read";
import type { Prisma } from "../../generated/prisma/client";
import { mediaIdFromUrl } from "../media/prisma-media-urls";
import { resetDemoCatalog } from "./prisma-demo-catalog";
import { productInclude, toProductCard, toProductRecords } from "./prisma-product-records";
import {
  ProductRepository,
  type ProductCard,
  type ProductDetail,
  type ProductFilter,
  type ProductRecord,
  type ProductSearchResult,
} from "./product.repository";
import { fold } from "./search/text-match";

@Injectable()
export class PrismaProductRepository extends ProductRepository implements Resettable {
  private readonly publicRecords = new SharedRead(() => this.load({ status: "approved" }));

  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient, registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  /** Khôi phục cả lô và nhật ký: các bảng của mô-đun catalog khóa ngoại lẫn nhau nên đặt lại chung một giao dịch. */
  reset(): Promise<void> {
    return inPrismaTransaction(this.prisma, resetDemoCatalog);
  }

  private async load(where: Prisma.ProductWhereInput, options: { take?: number; newestFirst?: boolean } = {}): Promise<ProductRecord[]> {
    const client = currentPrisma(this.prisma);
    const rows = await client.product.findMany({
      where,
      include: productInclude,
      orderBy: { id: options.newestFirst ? "desc" : "asc" },
      take: options.take,
    });
    return toProductRecords(client, rows);
  }

  listPublicRecords(): Promise<ProductRecord[]> {
    return insideTransaction(this.prisma) ? this.load({ status: "approved" }) : this.publicRecords.get();
  }

  async search(filter: ProductFilter): Promise<ProductSearchResult> {
    const records = await this.listPublicRecords();
    const byId = new Map(records.map((p) => [p.id, p]));
    const candidates = filter.rankedIds
      ? filter.rankedIds.map((id) => byId.get(id)).filter((p): p is ProductRecord => p !== undefined)
      : records;

    const matched: ProductRecord[] = [];
    for (const p of candidates) {
      if (filter.categoryId && p.categoryId !== filter.categoryId) continue;
      if (filter.region && filter.region.trim()) {
        const normRegion = fold(filter.region.trim());
        const normSupplierRegion = fold(p.supplier.growingRegion);
        if (!normSupplierRegion.includes(normRegion)) continue;
      }
      if (filter.cert && !p.certifications.includes(filter.cert)) continue;
      if (filter.inStock !== undefined) {
        const hasStock = Boolean(p.listing && p.listing.available > 0);
        if (filter.inStock !== hasStock) continue;
      }
      if (filter.inSeason !== undefined && p.inSeason !== filter.inSeason) continue;
      if (filter.minPrice !== undefined && (!p.listing || p.listing.unitPrice < filter.minPrice)) continue;
      if (filter.maxPrice !== undefined && (!p.listing || p.listing.unitPrice > filter.maxPrice)) continue;
      matched.push(p);
    }

    const limit = filter.limit && filter.limit > 0 ? Math.min(filter.limit, 100) : 20;
    let offset = 0;
    if (filter.cursor) {
      const parsed = parseInt(filter.cursor, 10);
      if (!Number.isNaN(parsed) && parsed >= 0) offset = parsed;
    }

    const paged = matched.slice(offset, offset + limit);
    const hasNext = offset + limit < matched.length;
    const nextCursor = hasNext ? String(offset + limit) : null;

    return {
      items: paged.map(toProductCard),
      nextCursor,
    };
  }

  async findById(id: string): Promise<ProductDetail | null> {
    const key = toDbId(id);
    return key === null ? null : ((await this.load({ id: key, status: "approved" }))[0] ?? null);
  }

  async findByListingId(listingId: string): Promise<ProductDetail | null> {
    const key = toDbId(listingId);
    if (key === null) return null;
    const client = currentPrisma(this.prisma);
    const listing = await client.listing.findFirst({ where: { id: key, status: "active" } });
    if (!listing) return null;
    const row = await client.product.findFirst({ where: { id: listing.productId, status: "approved" }, include: productInclude });
    return row ? ((await toProductRecords(client, [row], listing))[0] ?? null) : null;
  }

  async findBySupplierId(supplierId: string): Promise<ProductCard[]> {
    const key = toDbId(supplierId);
    return key === null ? [] : (await this.load({ supplierId: key, status: "approved" })).map(toProductCard);
  }

  async findSimilar(categoryId: string, excludeId: string, limit = 4): Promise<ProductCard[]> {
    const category = toDbId(categoryId);
    const exclude = toDbId(excludeId);
    if (category === null || exclude === null) return [];
    return (await this.load({ categoryId: category, status: "approved", NOT: { id: exclude } }, { take: limit })).map(toProductCard);
  }

  async countByCategory(): Promise<Record<string, number>> {
    const groups = await this.prisma.product.groupBy({ by: ["categoryId"], where: { status: "approved" }, _count: true });
    return Object.fromEntries(groups.map((g) => [g.categoryId.toString(), g._count]));
  }

  async findRecord(id: string): Promise<ProductRecord | null> {
    const key = toDbId(id);
    return key === null ? null : ((await this.load({ id: key }))[0] ?? null);
  }

  async findRecordsBySupplier(supplierId: string): Promise<ProductRecord[]> {
    const key = toDbId(supplierId);
    return key === null ? [] : this.load({ supplierId: key }, { newestFirst: true });
  }

  async create(record: Omit<ProductRecord, "id">): Promise<ProductRecord> {
    const row = await this.prisma.product.create({
      data: {
        supplierId: BigInt(record.supplier.id),
        categoryId: BigInt(record.categoryId ?? ""),
        name: record.name,
        description: record.description,
        unit: record.unit,
        imageIds: record.imageUrls.flatMap((url) => mediaIdFromUrl(url) ?? []),
        referenceRetailPrice: record.referenceRetailPrice ?? null,
        seasonality: record.seasonality ?? null,
        certificationTypes: record.certifications,
        inSeason: record.inSeason,
        status: record.status ?? "draft",
        rejectReason: record.rejectReason ?? null,
      },
      include: productInclude,
    });
    return (await toProductRecords(this.prisma, [row]))[0]!;
  }

  async update(id: string, patch: Partial<ProductRecord>): Promise<ProductRecord | null> {
    const key = toDbId(id);
    if (key === null) return null;
    const row = await nullIfMissing(
      this.prisma.product.update({
        where: { id: key },
        data: {
          name: patch.name,
          description: patch.description,
          unit: patch.unit,
          categoryId: patch.categoryId === undefined ? undefined : BigInt(patch.categoryId),
          status: patch.status,
          rejectReason: patch.rejectReason,
          referenceRetailPrice: patch.referenceRetailPrice,
          seasonality: patch.seasonality,
        },
        include: productInclude,
      }),
    );
    return row ? ((await toProductRecords(this.prisma, [row]))[0] ?? null) : null;
  }
}
