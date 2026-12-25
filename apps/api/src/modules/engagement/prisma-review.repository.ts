import { Inject, Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { PRISMA_CLIENT, type PrismaClient } from "../../core/prisma";
import { Prisma, type Review } from "../../generated/prisma/client";
import { ReviewRepository, type ReviewRecord } from "./review.repository";

function toRecord(row: Review): ReviewRecord {
  return {
    id: String(row.id),
    orderId: String(row.orderId),
    orderItemId: String(row.orderItemId),
    productId: String(row.productId),
    supplierId: String(row.supplierId),
    buyerUserId: String(row.buyerUserId),
    rating: row.rating,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class PrismaReviewRepository extends ReviewRepository implements Resettable {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient, registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  async reset(): Promise<void> {
    await this.prisma.$transaction([this.prisma.reviewReply.deleteMany(), this.prisma.review.deleteMany()]);
  }

  async create(review: Omit<ReviewRecord, "id">): Promise<ReviewRecord | null> {
    try {
      return toRecord(await this.prisma.review.create({ data: {
        orderId: BigInt(review.orderId),
        orderItemId: BigInt(review.orderItemId),
        productId: BigInt(review.productId),
        supplierId: BigInt(review.supplierId),
        buyerUserId: BigInt(review.buyerUserId),
        rating: review.rating,
        content: review.content,
        createdAt: new Date(review.createdAt),
      } }));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return null;
      throw error;
    }
  }

  async findByOrder(orderId: string): Promise<ReviewRecord[]> {
    const rows = await this.prisma.review.findMany({ where: { orderId: BigInt(orderId) }, orderBy: { id: "desc" } });
    return rows.map(toRecord);
  }

  async findByProduct(productId: string, offset: number, limit: number): Promise<ReviewRecord[]> {
    const rows = await this.prisma.review.findMany({
      where: { productId: BigInt(productId), status: "published" }, orderBy: { id: "desc" }, skip: offset, take: limit,
    });
    return rows.map(toRecord);
  }

  async summarize(productId: string): Promise<{ count: number; average: number | null }> {
    const result = await this.prisma.review.aggregate({
      where: { productId: BigInt(productId), status: "published" }, _count: true, _avg: { rating: true },
    });
    return { count: result._count, average: result._avg.rating };
  }
}
