import request from "supertest";
import { PRISMA_CLIENT, type PrismaClient } from "../src/core/prisma";
import { EMBEDDING_DIM, EmbeddingProvider } from "../src/integrations/embedding-provider";
import { ProductEmbeddingIndex } from "../src/modules/catalog/search/product-embedding-index";
import { createTestApp, login, type TestApp } from "./support";

const describePg = process.env.STORAGE === "prisma" ? describe : describe.skip;
const QUERY = "quà tết";

/** Sản phẩm đích trên trục 0; câu QUERY có cosine 0,6 với nó, câu khác vuông góc với mọi sản phẩm. */
class StubEmbedder extends EmbeddingProvider {
  async embed(texts: string[]): Promise<Float32Array[]> {
    return texts.map((text) => {
      const v = new Float32Array(EMBEDDING_DIM);
      if (text.includes(". ")) v[text.startsWith("Dâu tây Hana") ? 0 : 2] = 1;
      else if (text === QUERY) [v[0], v[1]] = [0.6, 0.8];
      else v[3] = 1;
      return v;
    });
  }
}

describePg("Từ điển tìm kiếm trên PostgreSQL (FR12.4)", () => {
  let t: TestApp;
  const db = () => t.app.get<PrismaClient>(PRISMA_CLIENT);
  const start = async () => {
    t = await createTestApp([], (b) => b.overrideProvider(EmbeddingProvider).useValue(new StubEmbedder()));
    await t.app.get(ProductEmbeddingIndex).whenBuilt();
  };
  const restart = async () => {
    await t.app.close();
    await start();
    return login(t, "chu@farmery.vn");
  };
  const search = async () => (await request(t.http()).get("/api/products").query({ q: QUERY }).expect(200)).body.total as number;
  const get = async (path: string, token: string) =>
    (await request(t.http()).get(path).auth(token, { type: "bearer" }).expect(200)).body;
  const post = (path: string, token: string) => request(t.http()).post(path).auth(token, { type: "bearer" });

  beforeAll(start, 60_000);

  afterAll(async () => {
    await request(t.http()).post("/api/dev/reset");
    await t?.app.close();
  }, 60_000);

  beforeEach(async () => {
    await request(t.http()).post("/api/dev/reset").expect(204);
  }, 60_000);

  it("nhật ký, khái niệm đã học và lệnh gỡ giữ nguyên qua lần khởi động lại", async () => {
    for (let i = 0; i < 5; i++) await search();
    expect(await db().searchQueryLog.count()).toBe(5);
    let owner = await login(t, "chu@farmery.vn");
    expect((await post("/api/admin/search-concepts/run", owner).expect(200)).body).toEqual({ ran: true, applied: 1, rejected: 0 });

    owner = await restart();
    const [concept] = await get("/api/admin/search-concepts", owner);
    expect(concept).toMatchObject({ keyPhrase: QUERY, status: "applied", targetValue: "Dâu tây Đà Lạt", confidence: 0.6 });
    expect(await search()).toBeGreaterThan(1);

    await post(`/api/admin/search-concepts/${concept.id}/remove`, owner).send({ reason: "Ghép sai danh mục" }).expect(200);
    owner = await restart();
    expect((await get("/api/admin/search-concepts?status=removed", owner))[0].decidedBy).not.toBeNull();
    expect(await search()).toBe(1);
  }, 120_000);

  it("công tắc, danh sách chặn và cảnh báo lưu xuống cơ sở dữ liệu", async () => {
    let owner = await login(t, "chu@farmery.vn");
    await request(t.http())
      .put("/api/admin/search-dictionary")
      .auth(owner, { type: "bearer" })
      .send({ enabled: false, blockedTerms: ["tết"] })
      .expect(200);
    owner = await restart();
    expect(await get("/api/admin/search-dictionary", owner)).toMatchObject({ enabled: false, blockedTerms: ["tết"], alerts: [] });
    await search();
    expect(await db().searchQueryLog.count()).toBe(0);

    await db().thresholdAlert.create({
      data: { ruleKey: "search_dictionary.quota_exceeded", targetType: "search_dictionary", targetId: 0n, observedValue: 6, thresholdValue: 5 },
    });
    const { alerts } = await get("/api/admin/search-dictionary", owner);
    expect(alerts).toEqual([expect.objectContaining({ rule: "quota_exceeded", observedValue: 6, thresholdValue: 5 })]);
    await post(`/api/admin/search-dictionary/alerts/${alerts[0].id}/acknowledge`, owner).expect(204);
    expect((await get("/api/admin/search-dictionary", owner)).alerts).toEqual([]);
  }, 120_000);
});
