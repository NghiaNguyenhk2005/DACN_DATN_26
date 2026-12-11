import request from "supertest";
import type { Schema } from "@farmery/contract";
import { addAddress, createTestApp, firstSlot, login, place, setCart, type TestApp } from "./support";

type Notification = Schema<"Notification">;
type Inbox = { items: Notification[]; nextCursor: string | null; unreadCount: number };

describe("Thông báo trong web (FR11.1)", () => {
  let t: TestApp;
  let buyer: string;
  let other: string;
  let staff: string;
  let orderId: string;

  const inbox = async (token: string, query: Record<string, string> = {}): Promise<Inbox> =>
    (await request(t.http()).get("/api/me/notifications").query(query).auth(token, { type: "bearer" }).expect(200)).body;
  const post = (token: string, path: string) => request(t.http()).post(`/api/me/notifications/${path}`).auth(token, { type: "bearer" });

  beforeAll(async () => {
    t = await createTestApp();
    buyer = await login(t, "khachle@example.com");
    other = await login(t, "khachsi@example.com");
    staff = await login(t, "vanhanh@farmery.vn");
    const addressId = await addAddress(t, buyer);
    await setCart(t, buyer, "217", 1).expect(200);
    const slot = await firstSlot(t, buyer, addressId);
    orderId = (await place(t, buyer, { addressId, paymentOption: "prepaid", ...slot }).expect(201)).body.id;
  });
  afterAll(() => t.app.close());

  it("đặt đơn sinh thông báo cho người mua và nhân viên vận hành", async () => {
    const mine = await inbox(buyer);
    expect(mine.unreadCount).toBe(1);
    expect(mine.items[0]).toMatchObject({ eventType: "OrderPlaced", link: `/don-hang/${orderId}`, readAt: null });
    expect((await inbox(staff)).items[0]).toMatchObject({ eventType: "OrderPlaced", link: `/van-hanh/${orderId}` });
  });

  it("chỉ thấy và chỉ đánh dấu được thông báo của mình", async () => {
    expect((await inbox(other)).items).toHaveLength(0);
    const id = (await inbox(buyer)).items[0]!.id;
    await post(other, `${id}/read`).expect(404);
    expect((await inbox(buyer)).unreadCount).toBe(1);
  });

  it("thanh toán thành công báo cho đúng người mua", async () => {
    await request(t.http()).post(`/api/orders/${orderId}/pay`).auth(buyer, { type: "bearer" }).expect(200);
    const mine = await inbox(buyer);
    expect(mine.items.map((n) => n.eventType)).toEqual(["PaymentSucceeded", "OrderPlaced"]);
    expect((await inbox(other)).items).toHaveLength(0);
  });

  it("hủy đơn đã trả báo hủy và hoàn tiền", async () => {
    await request(t.http()).post(`/api/orders/${orderId}/cancel`).auth(buyer, { type: "bearer" }).expect(200);
    const types = (await inbox(buyer)).items.map((n) => n.eventType);
    expect(types).toEqual(expect.arrayContaining(["OrderCancelled", "Refunded"]));
  });

  it("đánh dấu một rồi tất cả làm giảm số chưa đọc", async () => {
    const before = await inbox(buyer);
    await post(buyer, `${before.items[0]!.id}/read`).expect(204);
    expect((await inbox(buyer)).unreadCount).toBe(before.unreadCount - 1);
    await post(buyer, "read-all").expect(204);
    expect((await inbox(buyer)).unreadCount).toBe(0);
  });

  it("phân trang theo cursor", async () => {
    const first = await inbox(buyer, { limit: "2" });
    expect(first.items).toHaveLength(2);
    const second = await inbox(buyer, { limit: "2", cursor: first.nextCursor! });
    expect(second.items.map((n) => n.id)).not.toContain(first.items[0]!.id);
  });

  it("chưa đăng nhập bị 401", async () => {
    await request(t.http()).get("/api/me/notifications").expect(401);
  });
});
