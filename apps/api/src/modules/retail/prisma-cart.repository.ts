import { Inject, Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { PRISMA_CLIENT, currentPrisma, inPrismaTransaction, type PrismaClient } from "../../core/prisma";
import { CartRepository } from "./cart.repository";
import type { CartLine } from "./order.types";

@Injectable()
export class PrismaCartRepository extends CartRepository implements Resettable {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient, registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  async reset(): Promise<void> {
    await this.prisma.cartItem.deleteMany();
    await this.prisma.cart.deleteMany();
  }

  async findLines(userId: string): Promise<CartLine[]> {
    const cart = await currentPrisma(this.prisma).cart.findUnique({
      where: { userId: BigInt(userId) }, include: { cartItems: { orderBy: { listingId: "asc" } } },
    });
    return (cart?.cartItems ?? []).map((line) => ({ listingId: String(line.listingId), quantity: Number(line.quantity) }));
  }

  async setLine(userId: string, line: CartLine): Promise<void> {
    await inPrismaTransaction(this.prisma, async (tx) => {
      const id = BigInt(userId);
      const { id: cartId } = await tx.cart.upsert({ where: { userId: id }, create: { userId: id }, update: {} });
      const listingId = BigInt(line.listingId);
      await tx.cartItem.upsert({
        where: { cartId_listingId: { cartId, listingId } },
        create: { cartId, listingId, quantity: line.quantity },
        update: { quantity: line.quantity },
      });
    });
  }

  async removeLine(userId: string, listingId: string): Promise<void> {
    await currentPrisma(this.prisma).cartItem.deleteMany({ where: { cart: { userId: BigInt(userId) }, listingId: BigInt(listingId) } });
  }

  async clear(userId: string): Promise<void> {
    await currentPrisma(this.prisma).cartItem.deleteMany({ where: { cart: { userId: BigInt(userId) } } });
  }
}
