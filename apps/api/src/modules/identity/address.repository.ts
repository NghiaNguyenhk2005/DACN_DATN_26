import type { Schema } from "@farmery/contract";
import { HttpStatus } from "@nestjs/common";
import { ProblemException } from "../../core/problem";

export type Address = Schema<"Address">;
export type AddressInput = Schema<"AddressInput">;

export function checkAddressLimit(count: number): void {
  if (count >= 20) {
    throw new ProblemException(HttpStatus.UNPROCESSABLE_ENTITY, "ADDRESS_LIMIT_REACHED", "Mỗi tài khoản lưu tối đa 20 địa chỉ");
  }
}

export abstract class AddressRepository {
  abstract findByUserId(userId: string): Promise<Address[]>;
  abstract findOne(userId: string, addressId: string): Promise<Address | null>;
  /** Địa chỉ đầu tiên của người dùng tự thành mặc định; `isDefault: true` bỏ mặc định của địa chỉ cũ. */
  abstract create(userId: string, input: AddressInput): Promise<Address>;
  abstract update(userId: string, addressId: string, input: AddressInput): Promise<Address | null>;
  abstract remove(userId: string, addressId: string): Promise<boolean>;
}
