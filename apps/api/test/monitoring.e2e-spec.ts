import request from "supertest";
import type { Schema } from "@farmery/contract";
import { addAddress, createTestApp, login, place, setCart, type TestApp } from "./support";

const TIMEOUT = 60_000;
type Tile = Schema<"MonitoringTile">;
type OrderStatus = Schema<"OrderStatus">;

// Đồng hồ test: thứ Tư 21/10/2026 10:00 giờ Việt Nam. Mỗi luật có tình huống kích hoạt và tình huống đối chứng.
describe("Bảng giám sát cảnh báo (FR10.5, FR10.2)", () => {
  let t: TestApp;
  let buyer: string;
  let ops: string;
  let warehouse: string;
  let owner: string;
  let addressId: string;

  beforeAll(async () => { t = await createTestApp(); }, TIMEOUT);
  afterAll(async () => { await t?.app.close(); });
  beforeEach(async () => {
    t.clock.set("2026-10-21T03:00:00Z");
    await request(t.http()).post("/api/dev/reset").expect(204);
    [buyer, ops, warehouse, owner] = await Promise.all(
      ["khachle@example.com", "vanhanh@farmery.vn", "kho@farmery.vn", "chu@farmery.vn"].map((email) => login(t, email)),
    ) as [string, string, string, string];
    addressId = await addAddress(t, buyer);
  }, TIMEOUT);

  const post = (path: string, token: string, body?: object) =>
    request(t.http()).post(`/api${path}`).auth(token, { type: "bearer" }).send(body);
  const board = async (token = ops) =>
    (await request(t.http()).get("/api/admin/monitoring").auth(token, { type: "bearer" }).expect(200)).body as Schema<"MonitoringBoard">;
  const tile = async (key: Tile["key"], token = ops) => (await board(token)).tiles.find((x) => x.key === key)!;
  const counts = async (key: Tile["key"], token = ops) => {
    const { warning, critical } = await tile(key, token);
    return { warning, critical };
  };
  const vn = (time: string) => t.clock.set(new Date(`${time}:00+07:00`).toISOString());

  async function order(deliveryDate = "2026-10-22", deliverySlot = "14:00-17:00") {
    await setCart(t, buyer, "201", 1).expect(200);
    return (await place(t, buyer, { addressId, deliveryDate, deliverySlot, paymentOption: "cod" }).expect(201)).body.id as string;
  }
  async function advance(id: string, ...steps: OrderStatus[]) {
    for (const expectedStatus of steps) await post(`/admin/orders/${id}/advance`, ops, { expectedStatus }).expect(200);
  }
  const TO_DELIVERING: OrderStatus[] = ["paid", "packing", "on_trip", "handed_to_3pl"];

  it("mỗi vai trò chỉ thấy ô của mình", async () => {
    const keys = async (token: string) => (await board(token)).tiles.map((x) => x.key);
    expect(await keys(await login(t, "thumua@farmery.vn"))).toEqual(["expiring_lots"]);
    expect(await keys(warehouse)).toEqual(["expiring_lots", "trips"]);
    expect(await keys(ops)).toEqual(["expiring_lots", "trips", "late_orders", "complaints", "alerts"]);
    expect(await keys(owner)).toEqual(["alerts"]);
    await request(t.http()).get("/api/admin/monitoring").auth(buyer, { type: "bearer" }).expect(403);
  }, TIMEOUT);

  it("lô cận hạn: còn 2 ngày là vàng, quá hạn là đỏ, còn 3 ngày thì không báo", async () => {
    const holdings = (await request(t.http()).get("/api/admin/inventory/holdings").auth(ops, { type: "bearer" }).expect(200)).body as Schema<"StockHolding">[];
    const lot = holdings.filter((h) => h.ownerType === "farmery" && h.qtyOnHand > 0)[0]!;
    const levelAt = async (days: number) => {
      const day = new Date(Date.parse(`${lot.bestBefore}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
      vn(`${day}T10:00`);
      ops = await login(t, "vanhanh@farmery.vn");
      return (await tile("expiring_lots")).items.find((i) => i.refId === lot.id)?.level;
    };
    expect([await levelAt(-3), await levelAt(-2), await levelAt(0), await levelAt(1)]).toEqual([undefined, "warning", "warning", "critical"]);
  }, TIMEOUT);

  it("chuyến trong ngày: tới 18:00 còn đơn chưa rời kho là vàng, quá 60 phút là đỏ; đơn đã lên chuyến thì không báo", async () => {
    const waiting = await order();
    const shipped = await order();
    await advance(shipped, "paid");
    vn("2026-10-21T17:59");
    expect(await counts("trips", warehouse)).toEqual({ warning: 0, critical: 0 });
    await post("/admin/transfer-trips", warehouse, { orderIds: [shipped] }).expect(201);
    vn("2026-10-21T18:00");
    const yellow = await tile("trips", warehouse);
    expect(yellow.items).toEqual([expect.objectContaining({ kind: "order", refId: waiting, level: "warning", dueAt: "2026-10-21T11:00:00.000Z" })]);
    vn("2026-10-21T19:00");
    expect(await counts("trips", warehouse)).toEqual({ warning: 1, critical: 0 });
    vn("2026-10-21T19:01");
    expect(await counts("trips", warehouse)).toEqual({ warning: 0, critical: 1 });
  }, TIMEOUT);

  it("chuyến trong ngày: đơn giao ngày kia đi chuyến hôm sau, không báo sớm", async () => {
    await order("2026-10-23");
    vn("2026-10-21T19:30");
    expect(await counts("trips", warehouse)).toEqual({ warning: 0, critical: 0 });
    vn("2026-10-22T18:00");
    expect(await counts("trips", await login(t, "kho@farmery.vn"))).toEqual({ warning: 1, critical: 0 });
  }, TIMEOUT);

  it("đơn trễ: đang giao còn 30 phút là vàng, hết khung giờ là đỏ; đã giao thì không báo", async () => {
    const late = await order();
    const done = await order();
    await advance(late, ...TO_DELIVERING);
    await advance(done, ...TO_DELIVERING, "delivering");
    vn("2026-10-22T16:29");
    ops = await login(t, "vanhanh@farmery.vn");
    expect(await counts("late_orders")).toEqual({ warning: 0, critical: 0 });
    vn("2026-10-22T16:30");
    expect((await tile("late_orders")).items).toEqual([expect.objectContaining({ refId: late, level: "warning" })]);
    vn("2026-10-22T17:01");
    expect((await tile("late_orders")).items).toEqual([expect.objectContaining({ refId: late, level: "critical" })]);
  }, TIMEOUT);

  it("khiếu nại: hạn 3 ngày làm việc bỏ qua cuối tuần; còn 4 giờ là vàng, quá hạn là đỏ, đã quyết định thì hết báo", async () => {
    const id = await order();
    await advance(id, ...TO_DELIVERING, "delivering");
    vn("2026-10-22T10:00"); // thứ Năm, nên hạn là 10:00 thứ Ba 27/10
    await post(`/orders/${id}/return-request`, await login(t, "khachle@example.com"), { reason: "Rau dập", photoUrl: "https://example.com/a.jpg" }).expect(201);
    vn("2026-10-27T05:59");
    ops = await login(t, "vanhanh@farmery.vn");
    expect(await counts("complaints")).toEqual({ warning: 0, critical: 0 });
    vn("2026-10-27T06:00");
    expect((await tile("complaints")).items).toEqual([
      expect.objectContaining({ refId: id, level: "warning", detail: "Rau dập", dueAt: "2026-10-27T03:00:00.000Z" }),
    ]);
    vn("2026-10-27T10:01");
    expect(await counts("complaints")).toEqual({ warning: 0, critical: 1 });
    await post(`/admin/orders/${id}/return-request/resolve`, ops, { decision: "rejected" }).expect(200);
    expect(await counts("complaints")).toEqual({ warning: 0, critical: 0 });
  }, TIMEOUT);

  it("tỷ lệ hủy: đủ mẫu và vượt ngưỡng mới báo; xác nhận xong thì im 24 giờ", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 4; i++) ids.push(await order());
    await post(`/orders/${ids[0]}/cancel`, buyer).expect(200);
    await post(`/orders/${ids[1]}/cancel`, buyer).expect(200);
    expect(await counts("alerts")).toEqual({ warning: 0, critical: 0 }); // 2/4 nhưng chưa đủ 5 đơn
    ids.push(await order());
    const [alert] = (await tile("alerts", owner)).items;
    expect(alert).toMatchObject({ kind: "order_alert", level: "critical", title: "Tỷ lệ hủy đơn bất thường", detail: "40% số đơn đặt trong 24 giờ, ngưỡng 30%" });
    expect(await counts("alerts")).toEqual({ warning: 0, critical: 1 });

    const path = `/admin/monitoring/alerts/${alert!.refId}/acknowledge`;
    await post(path, warehouse).expect(403);
    await post(path, ops).expect(204);
    await post(path, ops).expect(404);
    expect(await counts("alerts")).toEqual({ warning: 0, critical: 0 });
  }, TIMEOUT);

  it("tỷ lệ hủy dưới ngưỡng thì không báo; quản trị viên hạ ngưỡng thì báo", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push(await order());
    await post(`/orders/${ids[0]}/cancel`, buyer).expect(200);
    expect(await counts("alerts")).toEqual({ warning: 0, critical: 0 });
    await request(t.http()).put("/api/admin/settings").auth(owner, { type: "bearer" }).send({ cancelRatePercent: 20 }).expect(200);
    expect(await counts("alerts")).toEqual({ warning: 0, critical: 1 });
  }, TIMEOUT);

  it("tỷ lệ khiếu nại: 1/5 đơn đã giao vượt ngưỡng 10%; cùng số đơn mà không ai khiếu nại thì không báo", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      ids.push(await order());
      await advance(ids[i]!, ...TO_DELIVERING, "delivering");
    }
    expect(await counts("alerts")).toEqual({ warning: 0, critical: 0 });
    await post(`/orders/${ids[0]}/return-request`, buyer, { reason: "Thiếu hàng", photoUrl: "https://example.com/a.jpg" }).expect(201);
    expect((await tile("alerts")).items).toEqual([expect.objectContaining({ title: "Tỷ lệ khiếu nại cao", detail: "20% số đơn giao trong 7 ngày, ngưỡng 10%" })]);
  }, TIMEOUT);
});
