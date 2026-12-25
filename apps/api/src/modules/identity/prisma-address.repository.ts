import { Inject, Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { PRISMA_CLIENT, currentPrisma, type PrismaClient } from "../../core/prisma";
import type { Address as AddressRow, Prisma } from "../../generated/prisma/client";
import { AddressRepository, checkAddressLimit, type Address, type AddressInput } from "./address.repository";
import { DEMO_ADDRESS } from "./in-memory-address.repository";

function dto({ id, label, recipientName, phone, addressLine, ward, province, isDefault }: AddressRow): Address {
  return { id: String(id), ...(label ? { label } : {}), recipientName, phone, addressLine, ward, province, isDefault };
}

@Injectable()
export class PrismaAddressRepository extends AddressRepository implements Resettable {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient, registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  async reset(): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.address.deleteMany();
      await tx.address.create({ data: { ...DEMO_ADDRESS.input, userId: BigInt(DEMO_ADDRESS.userId) } });
    });
  }

  async findByUserId(userId: string): Promise<Address[]> {
    const rows = await this.prisma.address.findMany({
      where: { userId: BigInt(userId) },
      orderBy: [{ isDefault: "desc" }, { id: "desc" }],
    });
    return rows.map(dto);
  }

  async findOne(userId: string, addressId: string): Promise<Address | null> {
    const row = await currentPrisma(this.prisma).address.findFirst({ where: { userId: BigInt(userId), id: BigInt(addressId) } });
    return row ? dto(row) : null;
  }

  create(userId: string, input: AddressInput): Promise<Address> {
    return this.withUser(userId, async (tx, id) => {
      const count = await tx.address.count({ where: { userId: id } });
      checkAddressLimit(count);
      const isDefault = input.isDefault === true || count === 0;
      if (isDefault) await tx.address.updateMany({ where: { userId: id, isDefault: true }, data: { isDefault: false } });
      return dto(await tx.address.create({ data: { ...input, userId: id, isDefault } }));
    });
  }

  update(userId: string, addressId: string, input: AddressInput): Promise<Address | null> {
    return this.withUser(userId, async (tx, id) => {
      const row = await tx.address.findFirst({ where: { userId: id, id: BigInt(addressId) } });
      if (!row) return null;
      const isDefault = row.isDefault || input.isDefault === true;
      if (isDefault) await tx.address.updateMany({ where: { userId: id, isDefault: true }, data: { isDefault: false } });
      return dto(await tx.address.update({ where: { id: row.id }, data: { ...input, label: input.label ?? null, isDefault } }));
    });
  }

  remove(userId: string, addressId: string): Promise<boolean> {
    return this.withUser(userId, async (tx, id) => {
      const row = await tx.address.findFirst({ where: { userId: id, id: BigInt(addressId) } });
      if (!row) return false;
      await tx.address.delete({ where: { id: row.id } });
      if (row.isDefault) {
        const replacement = await tx.address.findFirst({ where: { userId: id }, orderBy: { id: "desc" } });
        if (replacement) await tx.address.update({ where: { id: replacement.id }, data: { isDefault: true } });
      }
      return true;
    });
  }

  private withUser<T>(userId: string, work: (tx: Prisma.TransactionClient, id: bigint) => Promise<T>): Promise<T> {
    const id = BigInt(userId);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM identity.users WHERE id = ${id} FOR UPDATE`;
      return work(tx, id);
    });
  }
}
