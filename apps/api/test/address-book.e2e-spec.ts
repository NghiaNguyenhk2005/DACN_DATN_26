import request from "supertest";
import { ADDRESS, addAddress, createTestApp, firstSlot, login, place, setCart, type TestApp } from "./support";

describe("Sổ địa chỉ", () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
    await request(t.http()).post("/api/dev/reset").expect(204);
  });
  afterAll(async () => { await t?.app.close(); });

  it("báo ngoài vùng giao và giữ ghi chú riêng của đơn đã đặt", async () => {
    const buyer = await login(t, "khach@example.com");
    const http = request(t.http());
    const address = await http.post("/api/me/addresses").auth(buyer, { type: "bearer" })
      .send({ ...ADDRESS, province: "Hà Nội" }).expect(201);
    await setCart(t, buyer, "201", 1).expect(200);
    const invalid = await http.post("/api/checkout/quote").auth(buyer, { type: "bearer" }).send({ addressId: address.body.id }).expect(422);
    expect(invalid.body.code).toBe("DELIVERY_AREA_UNSUPPORTED");
    const addressId = await addAddress(t, buyer);
    const slot = await firstSlot(t, buyer, addressId);
    const response = await place(t, buyer, {
      addressId, ...slot, paymentOption: "cod", deliveryNote: "Gọi khi tới cổng",
    }).expect(201);
    const order = await http.get(`/api/orders/${response.body.id}`).auth(buyer, { type: "bearer" }).expect(200);
    expect(order.body.deliveryNote).toBe("Gọi khi tới cổng");
    await http.post("/api/dev/reset").expect(204);
  });

  it("sửa, đổi mặc định, xóa và chọn lại mặc định cho địa chỉ còn lại", async () => {
    const buyer = await login(t, "khachle@example.com");
    const other = await login(t, "khachtuchoi@example.com");
    const http = request(t.http());
    const id = await addAddress(t, buyer);
    const path = `/api/me/addresses/${id}`;

    await http.put(path).auth(other, { type: "bearer" }).send(ADDRESS).expect(404);
    await http.delete(path).auth(other, { type: "bearer" }).expect(404);
    await http.put(path).auth(buyer, { type: "bearer" }).send({
      ...ADDRESS, addressLine: "15 Phan Đình Phùng", isDefault: true,
    }).expect(200);
    const list = () => http.get("/api/me/addresses").auth(buyer, { type: "bearer" }).expect(200);
    expect((await list()).body[0]).toMatchObject({ id, isDefault: true, addressLine: "15 Phan Đình Phùng" });
    await http.delete(path).auth(buyer, { type: "bearer" }).expect(204);
    expect((await list()).body.filter((row: { isDefault: boolean }) => row.isDefault)).toHaveLength(1);
    await http.delete(path).auth(buyer, { type: "bearer" }).expect(404);
  });
});
