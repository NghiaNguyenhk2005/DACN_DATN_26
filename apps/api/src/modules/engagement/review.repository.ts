export interface ReviewRecord {
  id: string;
  orderId: string;
  orderItemId: string;
  productId: string;
  supplierId: string;
  buyerUserId: string;
  rating: number;
  content: string | null;
  createdAt: string;
}

export abstract class ReviewRepository {
  /** null khi sản phẩm của đơn này đã được đánh giá. */
  abstract create(review: Omit<ReviewRecord, "id">): Promise<ReviewRecord | null>;
  abstract findByOrder(orderId: string): Promise<ReviewRecord[]>;
  /** Đánh giá đang hiển thị, mới nhất trước. */
  abstract findByProduct(productId: string, offset: number, limit: number): Promise<ReviewRecord[]>;
  abstract summarize(productId: string): Promise<{ count: number; average: number | null }>;
}
