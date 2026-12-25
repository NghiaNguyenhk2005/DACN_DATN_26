import { Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { ReviewRepository, type ReviewRecord } from "./review.repository";

@Injectable()
export class InMemoryReviewRepository extends ReviewRepository implements Resettable {
  private reviews: ReviewRecord[] = [];
  private nextId = 1;

  constructor(registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  reset(): void {
    this.reviews = [];
    this.nextId = 1;
  }

  async create(review: Omit<ReviewRecord, "id">): Promise<ReviewRecord | null> {
    if (this.reviews.some((r) => r.orderId === review.orderId && r.productId === review.productId)) return null;
    const created = { ...review, id: String(this.nextId++) };
    this.reviews.unshift(created);
    return { ...created };
  }

  async findByOrder(orderId: string): Promise<ReviewRecord[]> {
    return this.reviews.filter((r) => r.orderId === orderId).map((r) => ({ ...r }));
  }

  async findByProduct(productId: string, offset: number, limit: number): Promise<ReviewRecord[]> {
    return this.reviews.filter((r) => r.productId === productId).slice(offset, offset + limit).map((r) => ({ ...r }));
  }

  async summarize(productId: string): Promise<{ count: number; average: number | null }> {
    const ratings = this.reviews.filter((r) => r.productId === productId).map((r) => r.rating);
    return { count: ratings.length, average: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null };
  }
}
