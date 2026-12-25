import type { Listing, Prisma } from "../../generated/prisma/client";
import { loadMediaUrls } from "../media/prisma-media-urls";
import type { ProductCard, ProductRecord } from "./product.repository";

const PLACEHOLDER_IMAGE = "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=600";

export const productInclude = { category: true } satisfies Prisma.ProductInclude;
export type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function toWholesale(tiers: Prisma.PriceTierGetPayload<object>[], unit: string): ProductRecord["wholesale"] {
  const first = tiers[0];
  if (!first) return null;
  return {
    saleUnit: first.saleUnit ?? unit,
    minQuantity: Number(first.minQty),
    leadTimeDays: first.leadTimeDays ?? 0,
    tiers: tiers.map((t) => ({ minQuantity: Number(t.minQty), unitPrice: Number(t.unitPrice) })),
  };
}

/** Ghép dòng sản phẩm với nhà cung cấp, ảnh, tin bán và giá sỉ. `available` để 0, CatalogService điền từ dòng tồn. */
export async function toProductRecords(
  client: Prisma.TransactionClient,
  rows: ProductRow[],
  pinnedListing?: Listing,
): Promise<ProductRecord[]> {
  if (rows.length === 0) return [];
  const productIds = rows.map((r) => r.id);
  const [listings, suppliers, tiers, mediaUrl] = await Promise.all([
    pinnedListing
      ? [pinnedListing]
      : client.listing.findMany({ where: { productId: { in: productIds }, status: "active" }, orderBy: { id: "asc" } }),
    client.supplier.findMany({
      where: { id: { in: [...new Set(rows.map((r) => r.supplierId))] } },
      select: { id: true, displayName: true, growingRegion: true },
    }),
    client.priceTier.findMany({ where: { productId: { in: productIds } }, orderBy: { minQty: "asc" } }),
    loadMediaUrls(client, rows.flatMap((r) => r.imageIds)),
  ]);
  const listingOf = new Map(listings.map((l) => [l.productId, l]));
  const supplierOf = new Map(suppliers.map((s) => [s.id, s]));

  return rows.map((row) => {
    const listing = listingOf.get(row.id);
    const supplier = supplierOf.get(row.supplierId);
    const imageUrls = row.imageIds.map(mediaUrl);
    return {
      id: row.id.toString(),
      name: row.name,
      description: row.description ?? "",
      unit: row.unit,
      categoryId: row.categoryId.toString(),
      categoryName: row.category.name,
      imageUrls,
      imageUrl: imageUrls[0] ?? PLACEHOLDER_IMAGE,
      supplier: {
        id: row.supplierId.toString(),
        displayName: supplier?.displayName ?? "Nhà cung cấp",
        growingRegion: supplier?.growingRegion ?? "",
      },
      certifications: row.certificationTypes,
      inSeason: row.inSeason,
      ...(row.seasonality ? { seasonality: row.seasonality } : {}),
      status: row.status,
      rejectReason: row.rejectReason,
      referenceRetailPrice: row.referenceRetailPrice === null ? null : Number(row.referenceRetailPrice),
      listing: listing
        ? { id: listing.id.toString(), saleUnit: listing.saleUnit, unitPrice: Number(listing.unitPrice), available: 0 }
        : null,
      wholesale: toWholesale(tiers.filter((t) => t.productId === row.id), row.unit),
      batchesOnSale: [],
      similar: [],
    };
  });
}

export function toProductCard(p: ProductRecord): ProductCard {
  return {
    id: p.id,
    name: p.name,
    imageUrl: p.imageUrl,
    categoryName: p.categoryName,
    supplier: p.supplier,
    certifications: p.certifications,
    inSeason: p.inSeason,
    listing: p.listing,
  };
}
