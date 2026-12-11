import { createSeed } from "@farmery/mock-data";
import request from "supertest";
import { TokenService } from "../src/core/token.service";
import { createTestApp, type TestApp } from "./support";

const DAY_MS = 86_400_000;
const vnDay = (offset: number) => new Date(Date.now() + offset * DAY_MS).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

describe("Dữ liệu mẫu nhất quán", () => {
  // Rạng sáng giờ Việt Nam là lúc ngày đã dời dễ rơi vào tương lai nhất.
  it.each(["2026-12-11T00:30:00+07:00", "2027-03-05T23:00:00+07:00"])("không lô hay nhật ký nào được ghi sau thời điểm %s", (iso) => {
    const now = new Date(iso);
    const seed = createSeed(now);
    const later = [...seed.batches, ...seed.farmingLogs].filter((r) => Date.parse(r.createdAt) > now.getTime());
    expect(later.map((r) => `${r.id} ${r.createdAt}`)).toEqual([]);
  });
});

describe("Việc duyệt mẫu và hạn khai ngày thu hoạch", () => {
  let t: TestApp;
  let seller: string;
  let staff: string;

  beforeAll(async () => {
    t = await createTestApp();
    const tokens = t.app.get(TokenService);
    seller = await tokens.sign({ id: "201", roles: ["seller"] });
    staff = await tokens.sign({ id: "301", roles: ["staff_moderation"] });
  });

  afterAll(() => t.app.close());

  it("việc duyệt 7001 được tạo cùng lúc khai lô, không ở tương lai", async () => {
    const res = await request(t.http()).get("/api/admin/review-tasks/7001").auth(staff, { type: "bearer" }).expect(200);
    const declared = createSeed().batches.find((b) => b.id === "1016")!.createdAt;
    expect(res.body.createdAt).toBe(declared);
    expect(Date.parse(res.body.createdAt)).toBeLessThanOrEqual(Date.now());
  });

  const create = (harvestDate: string) =>
    request(t.http())
      .post("/api/seller/batches")
      .auth(seller, { type: "bearer" })
      .send({ productId: "1", harvestDate, bestBefore: vnDay(14), declaredQuantity: 10 });

  it("nhận lô khai trước 2 ngày", async () => {
    await create(vnDay(2)).expect(201);
  });

  it("từ chối lô khai trước 3 ngày (422)", async () => {
    const res = await create(vnDay(3)).expect(422);
    expect(res.body.code).toBe("VALIDATION_FAILED");
  });
});
