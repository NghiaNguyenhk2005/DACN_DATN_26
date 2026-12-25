import { HttpStatus, Injectable } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { Clock } from "../../core/clock";
import { EventBus } from "../../core/events/event-bus";
import { ProblemException } from "../../core/problem";
import { CatalogService } from "../catalog/catalog.service";
import { IdentityService } from "../identity/identity.service";
import { RetailService, type PurchasedItem } from "../retail/retail.service";
import { ReviewRepository, type ReviewRecord } from "./review.repository";

/** "Trần Minh Anh" thành "T*** Anh": trang sản phẩm công khai không lộ họ tên đầy đủ. */
export function maskName(name: string): string {
  const words = name.trim().split(/\s+/);
  const first = [...(words[0] ?? "")][0] ?? "K";
  return words.length > 1 ? `${first}*** ${words.at(-1)}` : `${first}***`;
}

@Injectable()
export class EngagementService {
  constructor(
    private readonly reviews: ReviewRepository,
    private readonly retail: RetailService,
    private readonly catalog: CatalogService,
    private readonly identity: IdentityService,
    private readonly clock: Clock,
    private readonly events: EventBus,
  ) {}

  async createReview(userId: string, orderId: string, input: Schema<"ReviewInput">): Promise<Schema<"OrderReview">> {
    const { status, items } = await this.retail.purchasedItems(userId, orderId);
    const item = items.find((candidate) => candidate.id === input.orderItemId);
    if (!item) throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Đơn này không có dòng hàng cần đánh giá");
    if (status !== "completed") {
      throw new ProblemException(HttpStatus.UNPROCESSABLE_ENTITY, "ORDER_NOT_COMPLETED", "Chỉ đánh giá được sau khi đơn hoàn tất");
    }
    const batch = await this.catalog.getBatchById(item.batchId);
    const product = batch ? await this.catalog.getProductReview(batch.productId) : null;
    if (!product) throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Sản phẩm không còn trên sàn");

    const review = await this.reviews.create({
      orderId,
      orderItemId: item.id,
      productId: product.product.id,
      supplierId: product.supplier.id,
      buyerUserId: userId,
      rating: input.rating,
      content: input.content?.trim() || null,
      createdAt: this.clock.now().toISOString(),
    });
    if (!review) throw new ProblemException(HttpStatus.CONFLICT, "REVIEW_EXISTS", "Bạn đã đánh giá sản phẩm này cho đơn này");
    await this.events.publish("ReviewPosted", { reviewId: review.id, productId: review.productId, flagged: false });
    return this.toOrderReview(review, items);
  }

  async listOrderReviews(userId: string, orderId: string): Promise<Schema<"OrderReview">[]> {
    const { items } = await this.retail.purchasedItems(userId, orderId);
    return (await this.reviews.findByOrder(orderId)).map((review) => this.toOrderReview(review, items));
  }

  async listProductReviews(productId: string, offset: number, limit: number): Promise<Schema<"ProductReviews">> {
    if (!(await this.catalog.getProductReview(productId))) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy sản phẩm");
    }
    const [{ count, average }, rows] = await Promise.all([
      this.reviews.summarize(productId), this.reviews.findByProduct(productId, offset, limit),
    ]);
    return {
      averageRating: average === null ? null : Math.round(average * 10) / 10,
      reviewCount: count,
      items: await Promise.all(rows.map(async ({ id, rating, content, buyerUserId, createdAt }) => ({
        id, rating, content, createdAt, buyerName: maskName((await this.identity.displayName(buyerUserId)) ?? "Khách"),
      }))),
      nextCursor: offset + rows.length < count ? String(offset + rows.length) : null,
    };
  }

  private toOrderReview(review: ReviewRecord, items: PurchasedItem[]): Schema<"OrderReview"> {
    const { id, orderItemId, rating, content, createdAt } = review;
    const listingId = items.find((item) => item.id === orderItemId)?.listingId ?? orderItemId;
    return { id, orderItemId, listingId, rating, content, createdAt };
  }
}
