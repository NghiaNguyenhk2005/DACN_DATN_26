import { HttpStatus, Inject, Injectable, forwardRef } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { ProblemException } from "../../core/problem";
import { CategoryRepository, type Category } from "./category.repository";
import {
  ProductRepository,
  type ProductDetail,
  type ProductCard,
  type ProductFilter,
  type ProductRecord,
  type ProductSearchResult,
} from "./product.repository";
import {
  BatchRepository,
  type Batch,
  type BatchFilter,
  type FarmingLog,
} from "./batch.repository";
import { SupplierService } from "../supplier/supplier.service";
import { OperationsService } from "../operations/operations.service";
import { APP_CONFIG, type AppConfig } from "../../core/app-config";
import { InventoryService } from "../inventory/inventory.service";
import { EventBus } from "../../core/events/event-bus";
import { SharedRead } from "../../core/shared-read";
import type { AuthUser } from "../../core/token.service";
import { SemanticSearch } from "./search/semantic-search";
import { ProductEmbeddingIndex } from "./search/product-embedding-index";
import { KeywordSearch } from "./search/keyword-search";
import { fuseRrf } from "./search/fusion";
import { containsAllTokens, fold, tokenize } from "./search/text-match";
import { sortCards } from "./product-sort";
import { buildVocabulary, correctQuery, interpretQuery, PILOT_REGIONS } from "./search/query-understanding";

export type TraceView = Schema<"TraceView">;
export type PublicFarmingLog = Schema<"PublicFarmingLog">;

const MAX_HARVEST_AHEAD_DAYS = 2;

/** Ngày hôm nay theo giờ Việt Nam (UTC+7), dạng "YYYY-MM-DD". */
function todayVN(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
}

/** Ảnh chụp tin bán cho giỏ hàng: tên, giá, đơn vị tại thời điểm đọc. */
export interface ListingSnapshot {
  listingId: string;
  productId: string;
  productName: string;
  imageUrl: string | null;
  saleUnit: string;
  unitPrice: number;
}

type WithListing = { listing?: Schema<"Listing"> | null };
type Freshness = Schema<"BatchFreshness">;

function withStock<T extends WithListing>(item: T, availability: Map<string, number>): T {
  if (!item.listing) return item;
  return { ...item, listing: { ...item.listing, available: availability.get(item.listing.id) ?? 0 } };
}

/** Số sản phẩm tương tự tối đa (hợp đồng cho tối đa 5; trang chi tiết xếp một hàng 5 thẻ). */
const SIMILAR_LIMIT = 5;

@Injectable()
export class CatalogService {
  private readonly freshness = new SharedRead(() => this.loadFreshness());

  constructor(
    private readonly categories: CategoryRepository,
    private readonly products: ProductRepository,
    private readonly batches: BatchRepository,
    @Inject(forwardRef(() => SupplierService))
    private readonly supplierService: SupplierService,
    @Inject(forwardRef(() => OperationsService))
    private readonly operationsService: OperationsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly inventory: InventoryService,
    private readonly semantic: SemanticSearch,
    private readonly keyword: KeywordSearch,
    private readonly events: EventBus,
    private readonly vectorIndex: ProductEmbeddingIndex,
  ) {}

  /**
   * Xếp hạng theo câu tìm: bộ từ khóa và bộ ngữ nghĩa chạy song song, hợp nhất bằng RRF.
   * Khớp từ khóa yếu (chỉ ở mô tả) nặng bằng nửa. Cả hai rỗng thì lùi về khớp gần đúng.
   */
  private async rankByQuery(q: string): Promise<string[]> {
    const [keywordHits, semanticHits] = await Promise.all([this.keyword.rank(q), this.semantic.rank(q)]);
    const ids = fuseRrf([
      { hits: keywordHits, weight: (h) => (h.score >= 70 ? 1 : 0.5) },
      { hits: semanticHits, weight: () => 1 },
    ]);
    if (ids.length) return ids;
    return (await this.keyword.rank(q, { fuzzy: true })).map((h) => h.productId);
  }

  /** Kiểm tra lô `batchId` thuộc nhà cung cấp đang đăng nhập; ném 403 nếu không phải. */
  private async assertBatchOwnership(batchId: string, batch: Batch, user?: AuthUser): Promise<void> {
    if (!user) return; // anonymous / staff sẽ không qua controller này
    // staff roles bỏ qua ownership check
    if (user.roles?.some((r) => r.startsWith("staff_"))) return;
    try {
      const supplierId = await this.supplierService.requireSupplierId(user.id);
      const ownProductIds = new Set((await this.products.findRecordsBySupplier(supplierId)).map((p) => p.id));
      if (!ownProductIds.has(batch.productId)) {
        throw new ProblemException(HttpStatus.FORBIDDEN, "FORBIDDEN", `Lô hàng ${batchId} không thuộc tài khoản của bạn`);
      }
    } catch (e) {
      if (e instanceof ProblemException) throw e;
      // requireSupplierId ném lỗi khi không tìm được nhà cung cấp → 403
      throw new ProblemException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Không tìm thấy hồ sơ nhà cung cấp cho tài khoản này");
    }
  }

  /** Cây danh mục kèm số sản phẩm đang bán (danh mục cha cộng cả danh mục con). */
  async listCategories(): Promise<Category[]> {
    const [tree, counts] = await Promise.all([this.categories.findTree(), this.products.countByCategory()]);
    const withCount = (c: Category): Category => {
      const children = c.children.map(withCount);
      const productCount = (counts[c.id] ?? 0) + children.reduce((sum, ch) => sum + (ch.productCount ?? 0), 0);
      return { ...c, productCount, children };
    };
    return tree.map(withCount);
  }

  /** Lô bán trước của từng sản phẩm: lô đã duyệt, chưa thu hồi, hạn sử dụng sớm nhất. */
  private freshnessByProduct(): Promise<Map<string, Freshness>> {
    return this.freshness.get();
  }

  private async loadFreshness(): Promise<Map<string, Freshness>> {
    const approved = await this.batches.findBatches({ status: "approved" });
    const map = new Map<string, Freshness>();
    for (const b of approved) {
      if (b.recalledAt) continue;
      const cur = map.get(b.productId);
      if (!cur || b.bestBefore < cur.bestBefore) map.set(b.productId, { harvestDate: b.harvestDate, bestBefore: b.bestBefore });
    }
    return map;
  }

  private withFreshness<T extends ProductCard>(cards: T[], freshness: Map<string, Freshness>): T[] {
    return cards.map((c) => ({ ...c, saleBatch: freshness.get(c.id) ?? null }));
  }

  // Lượng còn bán được lấy từ dòng tồn (inventory), không dùng số tĩnh trong dữ liệu mẫu.
  // Lọc "còn hàng", sắp xếp và đếm tổng cần đủ kết quả khớp nên lấy hết rồi mới phân trang.
  async searchProducts(rawFilter: ProductFilter): Promise<ProductSearchResult & { total: number }> {
    const filter: ProductFilter = rawFilter.q?.trim() ? { ...rawFilter, rankedIds: await this.rankByQuery(rawFilter.q) } : rawFilter;
    const [availability, freshness] = await Promise.all([this.inventory.availabilityByListing(), this.freshnessByProduct()]);

    const { inStock, sort, cursor, limit, ...rest } = filter;
    const matched: ProductSearchResult["items"] = [];
    let next: string | undefined;
    do {
      const page = await this.products.search({ ...rest, cursor: next, limit: 100 });
      matched.push(...page.items);
      next = page.nextCursor ?? undefined;
    } while (next);

    let cards = this.withFreshness(matched.map((c) => withStock(c, availability)), freshness);
    if (inStock !== undefined) cards = cards.filter((c) => (c.listing ? c.listing.available > 0 : false) === inStock);
    if (sort) cards = sortCards(cards, sort);

    const pageSize = limit && limit > 0 ? Math.min(limit, 100) : 20;
    const parsed = cursor ? parseInt(cursor, 10) : 0;
    const offset = Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
    return {
      items: cards.slice(offset, offset + pageSize),
      nextCursor: offset + pageSize < cards.length ? String(offset + pageSize) : null,
      total: cards.length,
    };
  }

  /** Tin bán theo `listingId` cho giỏ hàng; null khi không có. */
  async getListing(listingId: string): Promise<ListingSnapshot | null> {
    const product = await this.products.findByListingId(listingId);
    if (!product?.listing) return null;
    return {
      listingId,
      productId: product.id,
      productName: product.name,
      imageUrl: product.imageUrl ?? null,
      saleUnit: product.listing.saleUnit,
      unitPrice: product.listing.unitPrice,
    };
  }

  /**
   * Sản phẩm tương tự (FR12.1): láng giềng gần nhất theo vector còn hàng, thiếu thì bù cùng danh mục.
   * Chưa có vector (chưa cấu hình dịch vụ AI hoặc chưa dựng xong chỉ mục) thì chỉ lấy cùng danh mục.
   */
  private async similarTo(productId: string, categoryId: string, availability: Map<string, number>): Promise<ProductCard[]> {
    const inStock = (c: ProductCard) => !c.listing || (availability.get(c.listing.id) ?? 0) > 0;
    const picked: ProductCard[] = [];
    const ids = new Set<string>([productId]);
    if (this.vectorIndex.ready) {
      const ranked = this.vectorIndex.neighbors(productId, SIMILAR_LIMIT * 3, this.vectorIndex.minSimSimilar).map((h) => h.productId);
      if (ranked.length) {
        const { items } = await this.products.search({ rankedIds: ranked, limit: ranked.length });
        for (const card of items) {
          if (picked.length >= SIMILAR_LIMIT) break;
          if (inStock(card)) {
            picked.push(card);
            ids.add(card.id);
          }
        }
      }
    }
    if (picked.length < SIMILAR_LIMIT) {
      for (const card of await this.products.findSimilar(categoryId, productId, 50)) {
        if (picked.length >= SIMILAR_LIMIT) break;
        if (!ids.has(card.id) && inStock(card)) {
          picked.push(card);
          ids.add(card.id);
        }
      }
    }
    return picked;
  }

  async getProduct(productId: string): Promise<ProductDetail> {
    const product = await this.products.findById(productId);
    if (!product) {
      throw new ProblemException(
        HttpStatus.NOT_FOUND,
        "NOT_FOUND",
        `Không tìm thấy sản phẩm với ID: ${productId}`,
      );
    }

    const batchesOnSale = await this.batches.findApprovedByProductId(productId);
    const categoryId = (product as { categoryId?: string }).categoryId ?? "";
    const [availability, freshness] = await Promise.all([this.inventory.availabilityByListing(), this.freshnessByProduct()]);
    const similar = await this.similarTo(productId, categoryId, availability);
    return withStock(
      {
        ...product,
        wholesale: product.wholesale ?? null,
        saleBatch: freshness.get(product.id) ?? null,
        batchesOnSale:
          batchesOnSale.length > 0 ? batchesOnSale : product.batchesOnSale,
        similar: this.withFreshness(similar.map((c) => withStock(c, availability)), freshness),
      },
      availability,
    );
  }

  async getPublicTrace(traceCode: string): Promise<TraceView> {
    const batch = await this.batches.findByTraceCode(traceCode);
    if (!batch || batch.status !== "approved") {
      throw new ProblemException(
        HttpStatus.NOT_FOUND,
        "NOT_FOUND",
        "Mã truy xuất không tồn tại hoặc lô hàng chưa được kiểm duyệt công khai",
      );
    }

    const product = await this.products.findById(batch.productId);
    if (!product) {
      throw new ProblemException(
        HttpStatus.NOT_FOUND,
        "NOT_FOUND",
        "Không tìm thấy thông tin sản phẩm tương ứng với lô hàng",
      );
    }

    const certifications =
      await this.supplierService.getSupplierCertifications(product.supplier.id);
    const rawLogs = await this.batches.findFarmingLogsByBatchId(batch.id);

    const logs: PublicFarmingLog[] = rawLogs.map((l) => ({
      activityDate: l.activityDate,
      activity: l.activity,
      description: l.description ?? null,
      imageUrls: l.imageUrls ?? [],
      isCorrection: Boolean(l.supersedesId),
      superseded: Boolean(l.superseded),
      enteredOnBehalf: Boolean(l.enteredBy?.onBehalf),
    }));

    const isRecalled = Boolean(batch.recalledAt);
    const recall = {
      recalled: isRecalled,
      reason: isRecalled ? (batch.recallReason ?? batch.rejectReason ?? "Lô hàng đã bị thu hồi") : null,
      recalledAt: batch.recalledAt ?? null,
    };

    return {
      traceCode: batch.traceCode ?? traceCode,
      product: {
        id: product.id,
        name: product.name,
        categoryName: product.categoryName ?? "",
        imageUrl: product.imageUrl ?? null,
      },
      supplier: product.supplier,
      batch: {
        batchCode: batch.batchCode,
        harvestDate: batch.harvestDate,
        bestBefore: batch.bestBefore,
      },
      certifications,
      logs,
      recall,
    };
  }

  getBatchById(batchId: string): Promise<Batch | null> {
    return this.batches.findById(batchId);
  }

  getFarmingLogsByBatchId(batchId: string): Promise<FarmingLog[]> {
    return this.batches.findFarmingLogsByBatchId(batchId);
  }

  private toSellerProduct(p: ProductRecord): Schema<"SellerProduct"> {
    return {
      id: p.id,
      name: p.name,
      categoryId: p.categoryId ?? "",
      unit: p.unit,
      status: p.status ?? "approved",
      rejectReason: p.rejectReason ?? null,
      imageUrl: p.imageUrl ?? null,
    };
  }

  async listSellerProducts(user?: AuthUser): Promise<Schema<"SellerProduct">[]> {
    const supplierId = await this.supplierService.requireSupplierId(user?.id);
    const records = await this.products.findRecordsBySupplier(supplierId);
    return records.map((p) => this.toSellerProduct(p));
  }

  /** Lô của nhà cung cấp đang đăng nhập (lọc theo sản phẩm của họ), mới nhất trước. */
  async listSellerBatches(filter: BatchFilter, user?: AuthUser): Promise<Batch[]> {
    const supplierId = await this.supplierService.requireSupplierId(user?.id);
    const own = new Set((await this.products.findRecordsBySupplier(supplierId)).map((p) => p.id));
    const batches = await this.batches.findBatches(filter);
    return batches.filter((b) => own.has(b.productId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  private findCategory(tree: Category[], id: string): Category | null {
    for (const c of tree) {
      if (c.id === id) return c;
      const hit = this.findCategory(c.children, id);
      if (hit) return hit;
    }
    return null;
  }

  async createSellerProduct(user: AuthUser | undefined, input: Schema<"ProductInput">): Promise<Schema<"SellerProduct">> {
    const supplierId = await this.supplierService.requireSupplierId(user?.id);
    const category = this.findCategory(await this.categories.findTree(), input.categoryId);
    if (!category || !category.isLeaf) {
      throw new ProblemException(HttpStatus.UNPROCESSABLE_ENTITY, "VALIDATION_FAILED", "Chọn một danh mục cụ thể (danh mục con).");
    }
    const certs = input.certifications ?? [];
    if (certs.length > 0) {
      const own = await this.supplierService.listSellerCertifications(user?.id);
      const declared = new Set(own.filter((c) => c.status !== "rejected").map((c) => c.type));
      const missing = certs.filter((c) => !declared.has(c));
      if (missing.length > 0) {
        throw new ProblemException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          "VALIDATION_FAILED",
          `Chưa khai báo chứng nhận ${missing.join(", ")}. Thêm chứng nhận trước khi gắn cho sản phẩm.`,
        );
      }
    }
    const profile = await this.supplierService.getSupplierProfile(supplierId);
    const created = await this.products.create({
      name: input.name.trim(),
      categoryId: category.id,
      categoryName: category.name,
      imageUrl: null,
      imageUrls: [],
      description: input.description?.trim() ?? "",
      unit: input.unit.trim(),
      ...(input.seasonality ? { seasonality: input.seasonality.trim() } : {}),
      inSeason: false,
      supplier: { id: profile.id, displayName: profile.displayName, growingRegion: profile.growingRegion },
      certifications: certs,
      listing: null,
      wholesale: null,
      batchesOnSale: [],
      similar: [],
      status: "pending_review",
      rejectReason: null,
      referenceRetailPrice: input.referenceRetailPrice ?? null,
    });
    await this.operationsService.createReviewTask("product", created.id, `Sản phẩm ${created.name} — ${profile.displayName}`);
    await this.events.publish("ProductChanged", { productId: created.id, change: "created" });
    return this.toSellerProduct(created);
  }

  /** Sửa sản phẩm bị từ chối hoặc bản nháp và gửi kiểm duyệt lại (FR4.1). */
  async updateSellerProduct(
    user: AuthUser | undefined,
    productId: string,
    input: Schema<"ProductUpdateInput">,
  ): Promise<Schema<"SellerProduct">> {
    const supplierId = await this.supplierService.requireSupplierId(user?.id);
    const existing = await this.products.findRecord(productId);
    if (!existing) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", `Không tìm thấy sản phẩm với ID: ${productId}`);
    }
    if (existing.supplier.id !== supplierId) {
      throw new ProblemException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Bạn không có quyền sửa sản phẩm này.");
    }
    if (existing.status !== "rejected" && existing.status !== "draft") {
      throw new ProblemException(
        HttpStatus.CONFLICT,
        "INVALID_STATE",
        "Chỉ có thể sửa và gửi duyệt lại sản phẩm bị từ chối hoặc bản nháp.",
      );
    }

    let categoryId = existing.categoryId ?? "1";
    let categoryName = existing.categoryName ?? "";
    if (input.categoryId !== undefined) {
      const tree = await this.categories.findTree();
      const flat = tree.flatMap((c) => [c, ...c.children]);
      const cat = flat.find((c) => c.id === input.categoryId);
      if (!cat || !cat.isLeaf) {
        throw new ProblemException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          "CATEGORY_NOT_LEAF",
          "Danh mục phải là danh mục lá.",
        );
      }
      categoryId = cat.id;
      categoryName = cat.name;
    }

    const updated = await this.products.update(productId, {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.unit !== undefined ? { unit: input.unit.trim() } : {}),
      ...(input.categoryId !== undefined ? { categoryId, categoryName } : {}),
      ...(input.referenceRetailPrice !== undefined ? { referenceRetailPrice: input.referenceRetailPrice } : {}),
      ...(input.seasonality !== undefined ? { seasonality: input.seasonality } : {}),
      status: "pending_review",
      rejectReason: null,
    });
    if (!updated) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", `Không tìm thấy sản phẩm với ID: ${productId}`);
    }
    const profile = await this.supplierService.getSupplierProfile(supplierId);
    await this.operationsService.createReviewTask("product", updated.id, `Sản phẩm ${updated.name} — ${profile.displayName}`);
    await this.events.publish("ProductChanged", { productId: updated.id, change: "created" });
    return this.toSellerProduct(updated);
  }

  /** Dữ liệu cho màn duyệt sản phẩm (ReviewTaskDetail.product). */
  async getProductReview(productId: string): Promise<NonNullable<Schema<"ReviewTaskDetail">["product"]> | null> {
    const p = await this.products.findRecord(productId);
    if (!p) return null;
    return {
      product: {
        id: p.id,
        name: p.name,
        categoryId: p.categoryId ?? "",
        categoryName: p.categoryName ?? "",
        unit: p.unit,
        description: p.description || null,
        imageUrls: p.imageUrls,
        referenceRetailPrice: p.referenceRetailPrice ?? null,
        seasonality: p.seasonality ?? null,
        status: p.status ?? "approved",
      },
      supplier: p.supplier,
    };
  }

  async decideProduct(productId: string, approved: boolean, reason?: string): Promise<void> {
    await this.products.update(productId, {
      status: approved ? "approved" : "rejected",
      rejectReason: approved ? null : (reason ?? null),
    });
    await this.events.publish("ProductChanged", { productId, change: approved ? "approved" : "rejected" });
  }

  /** Gợi ý khi gõ + hiểu câu tìm (GET /search/suggest). */
  async suggest(q: string): Promise<Schema<"SearchSuggest">> {
    const interpretation = interpretQuery(q);
    const keywords = interpretation.keywords;
    const folded = fold(keywords);
    const tree = await this.categories.findTree();
    const flat: Category[] = tree.flatMap((c) => [c, ...c.children]);

    const result = keywords ? await this.searchProducts({ q: keywords, limit: 5 }) : { items: [] as ProductCard[] };
    const products = result.items.map((p) => ({
      id: p.id,
      name: p.name,
      imageUrl: p.imageUrl ?? null,
      unitPrice: p.listing?.unitPrice ?? null,
      saleUnit: p.listing?.saleUnit ?? null,
    }));
    const keywordTokens = tokenize(keywords);
    const categories = folded
      ? flat
        .filter((c) => containsAllTokens(tokenize(c.name), keywordTokens))
        .slice(0, 3)
        .map((c) => ({ id: c.id, name: c.name }))
      : [];
    const regions = folded ? PILOT_REGIONS.filter((r) => fold(r).includes(folded)).slice(0, 3) : [];

    let correction: string | null = null;
    if (keywords && products.length === 0) {
      const all = await this.products.search({ limit: 100 });
      const vocab = buildVocabulary([...all.items.map((p) => p.name), ...flat.map((c) => c.name)]);
      correction = correctQuery(keywords, vocab);
    }
    return { products, categories, regions, interpretation, correction };
  }

  async getSellerBatch(batchId: string, user?: AuthUser): Promise<Batch> {
    const batch = await this.batches.findById(batchId);
    if (!batch) {
      throw new ProblemException(
        HttpStatus.NOT_FOUND,
        "NOT_FOUND",
        `Không tìm thấy lô hàng với ID: ${batchId}`,
      );
    }
    await this.assertBatchOwnership(batchId, batch, user);
    return batch;
  }

  private assertHarvestNotTooFar(harvestDate: string) {
    const latest = new Date(Date.parse(`${todayVN()}T00:00:00Z`) + MAX_HARVEST_AHEAD_DAYS * 86_400_000).toISOString().slice(0, 10);
    if (harvestDate > latest) {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "VALIDATION_FAILED",
        `Ngày thu hoạch chỉ được khai trước tối đa ${MAX_HARVEST_AHEAD_DAYS} ngày`,
      );
    }
  }

  async createBatch(input: Schema<"BatchInput">, user?: AuthUser): Promise<Batch> {
    const supplierId = user ? await this.supplierService.requireSupplierId(user.id) : undefined;
    const product = await this.products.findById(input.productId);
    if (!product) {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "VALIDATION_FAILED",
        `Không tìm thấy sản phẩm với ID: ${input.productId}`,
      );
    }

    // Bảo mật: chỉ được tạo lô cho sản phẩm đã duyệt của chính mình
    if (supplierId) {
      const record = await this.products.findRecord(input.productId);
      if (!record || record.supplier?.id !== supplierId) {
        throw new ProblemException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Sản phẩm không thuộc hồ sơ nhà cung cấp của bạn");
      }
      if ((record.status ?? "approved") !== "approved") {
        throw new ProblemException(HttpStatus.UNPROCESSABLE_ENTITY, "PRODUCT_NOT_APPROVED", "Chỉ được khai báo lô cho sản phẩm đã được duyệt");
      }
    }

    this.assertHarvestNotTooFar(input.harvestDate);

    if (input.bestBefore <= input.harvestDate) {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "VALIDATION_FAILED",
        "Hạn sử dụng (bestBefore) phải sau ngày thu hoạch (harvestDate)",
      );
    }

    if (input.declaredQuantity <= 0) {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "VALIDATION_FAILED",
        "Số lượng khai báo (declaredQuantity) phải lớn hơn 0",
      );
    }

    const initials =
      product.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase())
        .filter(Boolean)
        .slice(0, 4)
        .join("") || "LO";
    const yymm = todayVN().slice(2, 7).replace("-", "");
    const all = await this.batches.findBatches({});
    const codes = new Set(all.map((b) => b.batchCode));
    const codeOf = (seq: number) => `${initials}-${yymm}-${String(seq).padStart(2, "0")}`;
    // Hai sản phẩm có thể trùng chữ cái đầu, mã lô phải duy nhất toàn sàn.
    let seq = all.filter((b) => b.productId === product.id).length + 1;
    while (codes.has(codeOf(seq))) seq++;
    const batchCode = codeOf(seq);

    const id = String(Date.now());
    const now = new Date().toISOString();

    const batch: Batch = {
      id,
      batchCode,
      productId: product.id,
      productName: product.name,
      harvestDate: input.harvestDate,
      bestBefore: input.bestBefore,
      declaredQuantity: input.declaredQuantity,
      status: "pending_review",
      rejectReason: null,
      recallReason: null,
      traceCode: null,
      traceUrl: null,
      recalledAt: null,
      createdAt: now,
    };

    const created = await this.batches.createBatch(batch);
    await this.operationsService.createBatchReviewTask(created);
    return created;
  }

  async listFarmingLogs(batchId: string, user?: AuthUser): Promise<FarmingLog[]> {
    const batch = await this.batches.findById(batchId);
    if (!batch) {
      throw new ProblemException(
        HttpStatus.NOT_FOUND,
        "NOT_FOUND",
        `Không tìm thấy lô hàng với ID: ${batchId}`,
      );
    }
    await this.assertBatchOwnership(batchId, batch, user);
    return this.batches.findFarmingLogsByBatchId(batchId);
  }

  async appendFarmingLog(
    batchId: string,
    input: Schema<"FarmingLogInput">,
    user?: AuthUser,
  ): Promise<FarmingLog> {
    const batch = await this.batches.findById(batchId);
    if (!batch) {
      throw new ProblemException(
        HttpStatus.NOT_FOUND,
        "NOT_FOUND",
        `Không tìm thấy lô hàng với ID: ${batchId}`,
      );
    }
    await this.assertBatchOwnership(batchId, batch, user);

    const today = todayVN(); // YYYY-MM-DD theo giờ Việt Nam
    if (input.activityDate > today) {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "BATCH_DATE_INVALID",
        "Ngày hoạt động (activityDate) không được ở tương lai",
      );
    }

    if (input.supersedesId) {
      const oldLog = await this.batches.findFarmingLogById(input.supersedesId);
      if (!oldLog || oldLog.batchId !== batchId) {
        throw new ProblemException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          "LOG_SUPERSEDES_INVALID",
          "Bản ghi nhật ký cần đính chính không tồn tại hoặc không thuộc cùng lô hàng",
        );
      }
      // Chặn đính chính một dòng hai lần
      if (oldLog.superseded) {
        throw new ProblemException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          "LOG_ALREADY_SUPERSEDED",
          "Dòng nhật ký này đã được đính chính rồi. Không thể đính chính thêm lần nữa.",
        );
      }
      await this.batches.markFarmingLogSuperseded(input.supersedesId);
    }

    const isStaff = user?.roles?.some((r) => r.startsWith("staff_")) ?? false;
    const now = new Date().toISOString();

    const newLog: FarmingLog = {
      id: String(Date.now()),
      batchId,
      activityDate: input.activityDate,
      activity: input.activity,
      description: input.description ?? null,
      imageUrls: input.imageIds
        ? input.imageIds.map((id) => `http://localhost:4000/api/media/${id}`)
        : [],
      supersedesId: input.supersedesId ?? null,
      superseded: false,
      enteredBy: {
        userId: user?.id ?? "201",
        displayName: isStaff
          ? "Nhân viên hỗ trợ vùng"
          : "Người đại diện nhà cung cấp",
        onBehalf: isStaff,
      },
      createdAt: now,
    };

    const result = await this.batches.appendFarmingLog(newLog);
    return result;
  }

  async approveBatch(batchId: string): Promise<Batch> {
    const batch = await this.batches.findById(batchId);
    if (!batch) {
      throw new ProblemException(
        HttpStatus.NOT_FOUND,
        "NOT_FOUND",
        `Không tìm thấy lô hàng với ID: ${batchId}`,
      );
    }

    const traceCode = batch.traceCode ?? `TRC-${batch.batchCode}`;
    const shopOrigin = this.config.corsOrigins[0] ?? "http://localhost:3000";
    const traceUrl = `${shopOrigin}/truy-xuat/${traceCode}`;

    const updated = await this.batches.updateBatch(batchId, {
      status: "approved",
      rejectReason: null,
      traceCode,
      traceUrl,
    });

    // Lô được duyệt thì có hàng để bán: inventory nghe BatchApproved và mở dòng tồn của Farmery.
    const product = await this.products.findById(batch.productId);
    await this.events.publish("BatchApproved", {
      batchId: batch.id,
      batchCode: batch.batchCode,
      productId: batch.productId,
      productName: batch.productName,
      quantity: batch.declaredQuantity,
      harvestDate: batch.harvestDate,
      bestBefore: batch.bestBefore,
      listing: product?.listing ? { id: product.listing.id, saleUnit: product.listing.saleUnit } : null,
    });
    return updated!;
  }

  async rejectBatch(batchId: string, reason: string): Promise<Batch> {
    const batch = await this.batches.findById(batchId);
    if (!batch) {
      throw new ProblemException(
        HttpStatus.NOT_FOUND,
        "NOT_FOUND",
        `Không tìm thấy lô hàng với ID: ${batchId}`,
      );
    }

    const updated = await this.batches.updateBatch(batchId, {
      status: "rejected",
      rejectReason: reason,
      traceCode: null,
      traceUrl: null,
    });
    return updated!;
  }

  /** Sửa lô đang chờ duyệt hoặc nộp lại lô bị từ chối (giữ nguyên nhật ký canh tác). */
  async updateSellerBatch(
    user: AuthUser | undefined,
    batchId: string,
    input: Schema<"BatchUpdateInput">,
  ): Promise<Batch> {
    const batch = await this.batches.findById(batchId);
    if (!batch) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", `Không tìm thấy lô hàng với ID: ${batchId}`);
    }
    await this.assertBatchOwnership(batchId, batch, user);
    if (batch.status !== "pending_review" && batch.status !== "rejected") {
      throw new ProblemException(
        HttpStatus.CONFLICT,
        "INVALID_STATE",
        "Chỉ có thể sửa lô đang chờ duyệt hoặc nộp lại lô bị từ chối.",
      );
    }

    if (input.harvestDate) this.assertHarvestNotTooFar(input.harvestDate);
    const harvestDate = input.harvestDate ?? batch.harvestDate;
    const bestBefore = input.bestBefore ?? batch.bestBefore;
    if (bestBefore <= harvestDate) {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "INVALID_DATES",
        "Hạn sử dụng phải sau ngày thu hoạch.",
      );
    }

    const wasRejected = batch.status === "rejected";
    const updated = await this.batches.updateBatch(batchId, {
      harvestDate,
      bestBefore,
      declaredQuantity: input.declaredQuantity ?? batch.declaredQuantity,
      status: "pending_review",
      rejectReason: null,
    });
    if (!updated) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", `Không tìm thấy lô hàng với ID: ${batchId}`);
    }
    if (wasRejected) {
      await this.operationsService.createBatchReviewTask(updated);
    }
    return updated;
  }

  /** Rút lô đang chờ duyệt (chuyển sang trạng thái `hidden`). */
  async withdrawSellerBatch(user: AuthUser | undefined, batchId: string): Promise<Batch> {
    const batch = await this.batches.findById(batchId);
    if (!batch) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", `Không tìm thấy lô hàng với ID: ${batchId}`);
    }
    await this.assertBatchOwnership(batchId, batch, user);
    if (batch.status !== "pending_review") {
      throw new ProblemException(
        HttpStatus.CONFLICT,
        "INVALID_STATE",
        "Chỉ có thể rút lô đang ở trạng thái chờ duyệt.",
      );
    }
    const updated = await this.batches.updateBatch(batchId, { status: "hidden" });
    return updated!;
  }

  /** Thu hồi lô đã duyệt kèm lý do và khóa mọi dòng tồn liên quan (FR13.6). */
  async recallBatch(batchId: string, reason: string): Promise<Batch> {
    const batch = await this.batches.findById(batchId);
    if (!batch) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", `Không tìm thấy lô hàng với ID: ${batchId}`);
    }
    if (batch.status !== "approved" || batch.recalledAt) {
      throw new ProblemException(
        HttpStatus.CONFLICT,
        "INVALID_STATE",
        "Chỉ thu hồi được lô đã duyệt và chưa bị thu hồi trước đó.",
      );
    }

    const cleanReason = reason.trim();
    const updated = await this.batches.updateBatch(batchId, {
      recalledAt: new Date().toISOString(),
      recallReason: cleanReason,
    });
    await this.inventory.lockByBatch(batchId, cleanReason);
    return updated!;
  }
}
