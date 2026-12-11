import request from "supertest";
import { EMBEDDING_DIM, EmbeddingProvider, EmbeddingUnavailableError } from "../src/integrations/embedding-provider";
import { ProductEmbeddingIndex } from "../src/modules/catalog/search/product-embedding-index";
import { SearchDictionaryRepository } from "../src/modules/catalog/search/dictionary/search-dictionary.repository";
import { createTestApp, login, type TestApp } from "./support";

/**
 * Bộ nhúng giả: một sản phẩm "đích" nằm trên trục 0, sản phẩm khác trên trục 2. Câu tìm khai trong `similarity` có đúng
 * cosine đó với sản phẩm đích; câu không khai thì vuông góc với mọi sản phẩm.
 */
class StubEmbedder extends EmbeddingProvider {
  readonly similarity = new Map<string, number>();
  fail = false;

  async embed(texts: string[]): Promise<Float32Array[]> {
    if (this.fail) throw new EmbeddingUnavailableError("tắt");
    return texts.map((text) => {
      const v = new Float32Array(EMBEDDING_DIM);
      if (text.includes(". ")) v[text.startsWith(TARGET) ? 0 : 2] = 1;
      else {
        const sim = this.similarity.get(text);
        if (sim === undefined) v[3] = 1;
        else {
          v[0] = sim;
          v[1] = Math.sqrt(1 - sim * sim);
        }
      }
      return v;
    });
  }
}

/** Danh mục lá của sản phẩm này còn vài sản phẩm khác, nên học được khái niệm thì số kết quả tăng. */
const TARGET = "Dâu tây Hana";
const CLOSE = 0.6;
const QUERY = "quà tết";

describe("Từ điển tìm kiếm tự bổ sung (FR12.4)", () => {
  let t: TestApp;
  let repo: SearchDictionaryRepository;
  let owner: string;
  let ops: string;
  let buyer: string;
  const embedder = new StubEmbedder();

  beforeAll(async () => {
    t = await createTestApp([], (b) => b.overrideProvider(EmbeddingProvider).useValue(embedder));
    await t.app.get(ProductEmbeddingIndex).whenBuilt();
    repo = t.app.get(SearchDictionaryRepository);
  });

  beforeEach(async () => {
    embedder.fail = false;
    embedder.similarity.clear();
    embedder.similarity.set(QUERY, CLOSE);
    await request(t.http()).post("/api/dev/reset").expect(204);
    owner = await login(t, "chu@farmery.vn");
    ops = await login(t, "vanhanh@farmery.vn");
    buyer = await login(t, "khachle@example.com");
  });

  afterAll(async () => {
    await t.app.close();
  });

  const search = async (q: string) => (await request(t.http()).get("/api/products").query({ q }).expect(200)).body.total as number;
  const searchTimes = async (q: string, times: number) => {
    for (let i = 0; i < times; i++) await search(q);
  };
  const run = async () =>
    (await request(t.http()).post("/api/admin/search-concepts/run").auth(owner, { type: "bearer" }).expect(200)).body;
  const concepts = async () =>
    (await request(t.http()).get("/api/admin/search-concepts").auth(owner, { type: "bearer" }).expect(200)).body;
  const conceptOf = async (keyPhrase: string) => (await concepts()).find((c: { keyPhrase: string }) => c.keyPhrase === keyPhrase);
  const state = async (token = ops) =>
    (await request(t.http()).get("/api/admin/search-dictionary").auth(token, { type: "bearer" }).expect(200)).body;
  const update = (body: object, token = owner) =>
    request(t.http()).put("/api/admin/search-dictionary").auth(token, { type: "bearer" }).send(body);
  const logs = () => repo.logsSince(new Date(0));

  it("TC-74: câu lặp lại mà ít kết quả được tự học, ghi lịch sử và tìm lại ra thêm sản phẩm", async () => {
    expect(await search(QUERY)).toBe(1);
    await searchTimes(QUERY, 4);

    expect(await run()).toEqual({ ran: true, applied: 1, rejected: 0 });

    const concept = await conceptOf(QUERY);
    expect(concept).toMatchObject({
      status: "applied", source: "auto", targetType: "category", targetValue: "Dâu tây Đà Lạt", queryCount: 5, rejectReason: null,
    });
    expect(concept.confidence).toBeCloseTo(CLOSE, 3);
    expect(concept.decidedAt).toBe(t.clock.now().toISOString());
    expect(await search(QUERY)).toBeGreaterThan(1);
    expect(await search("qua tet")).toBeGreaterThan(1);
    // Chỉ khớp nguyên câu: câu dài hơn chứa khóa không được mở rộng.
    expect(await search("quà tết xqzv")).toBe(0);
  });

  describe("TC-75: đề xuất vi phạm ràng buộc không được áp dụng và ghi đúng lý do", () => {
    it("dưới ngưỡng cosine", async () => {
      // Câu riêng: bộ tìm kiếm giữ vector câu hỏi trong cache nên không đổi được cosine của câu đã dùng.
      embedder.similarity.set("quà quê", 0.4);
      const before = await search("quà quê");
      await searchTimes("quà quê", 4);
      expect(await run()).toEqual({ ran: true, applied: 0, rejected: 1 });
      expect(await conceptOf("quà quê")).toMatchObject({ status: "rejected", rejectReason: "below_similarity" });
      expect(await search("quà quê")).toBe(before);
    });

    it("chưa đủ số lần lặp", async () => {
      await searchTimes(QUERY, 4);
      await run();
      expect(await conceptOf(QUERY)).toMatchObject({ status: "rejected", rejectReason: "too_few_repeats", queryCount: 4 });
    });

    it("chứa từ bị chặn", async () => {
      embedder.similarity.set("cờ bạc xqzv", CLOSE);
      await searchTimes("cờ bạc xqzv", 5);
      await run();
      expect(await conceptOf("cờ bạc xqzv")).toMatchObject({ status: "blocked", rejectReason: "blocked_term" });
    });

    it("trùng khóa đã có trong từ điển viết tay", async () => {
      expect(await search("persimmon")).toBeLessThanOrEqual(2);
      await searchTimes("persimmon", 4);
      await run();
      expect(await conceptOf("persimmon")).toMatchObject({ status: "rejected", rejectReason: "duplicate_key" });
    });

    it("vượt hạn mức trong ngày, kèm cảnh báo", async () => {
      const queries = ["xqzv", "wkpj", "zzgh", "qqxw", "vvkz", "jjqx"];
      for (const q of queries) {
        embedder.similarity.set(q, CLOSE);
        await searchTimes(q, 5);
      }
      expect(await run()).toEqual({ ran: true, applied: 5, rejected: 1 });
      expect((await concepts()).filter((c: { rejectReason: string }) => c.rejectReason === "daily_quota")).toHaveLength(1);
      expect((await state()).alerts).toEqual([expect.objectContaining({ rule: "quota_exceeded", observedValue: 6, thresholdValue: 5 })]);
    });
  });

  it("TC-76: nhật ký chỉ có câu đã chuẩn hóa, số kết quả, thời điểm; bộ đo, gợi ý, lọc và trang sau không được ghi", async () => {
    await request(t.http()).get("/api/products").query({ q: "  Quà   TẾT " }).auth(buyer, { type: "bearer" }).expect(200);
    expect(await logs()).toEqual([{ query: QUERY, resultCount: 1, searchedAt: t.clock.now() }]);

    await request(t.http()).get("/api/products").query({ q: QUERY }).set("X-Search-Log", "off").expect(200);
    await request(t.http()).get("/api/search/suggest").query({ q: QUERY }).expect(200);
    await request(t.http()).get("/api/products").query({ q: QUERY, inStock: true }).expect(200);
    await request(t.http()).get("/api/products").query({ q: "rau", cursor: "20" }).expect(200);
    await request(t.http()).get("/api/products").expect(200);
    await search("0987654321");
    await search("an@example.com");
    expect(await logs()).toHaveLength(1);
  });

  describe("TC-77: tình huống bất thường sinh cảnh báo, tìm kiếm vẫn trả kết quả", () => {
    it("tỷ lệ câu rỗng tăng đột biến; xác nhận thì cảnh báo đóng", async () => {
      const now = t.clock.now().getTime();
      for (let i = 0; i < 20; i++) await repo.addLog({ query: "rau", resultCount: 8, searchedAt: new Date(now - 2 * 86_400_000) });
      for (let i = 0; i < 20; i++) await repo.addLog({ query: `rong ${i}`, resultCount: 0, searchedAt: new Date(now) });

      await run();
      await run();
      const { alerts } = await state();
      expect(alerts).toEqual([expect.objectContaining({ rule: "empty_rate_spike", observedValue: 1, thresholdValue: 0.2 })]);
      expect(await search("rau")).toBeGreaterThan(0);

      const ack = () =>
        request(t.http()).post(`/api/admin/search-dictionary/alerts/${alerts[0].id}/acknowledge`).auth(ops, { type: "bearer" });
      await ack().expect(204);
      await ack().expect(404);
      expect((await state()).alerts).toEqual([]);
    });

    it("dịch vụ AI không phản hồi khi chạy đề xuất", async () => {
      await searchTimes(QUERY, 5);
      embedder.fail = true;
      expect(await run()).toEqual({ ran: false, applied: 0, rejected: 0 });
      expect((await state()).alerts).toEqual([expect.objectContaining({ rule: "ai_unavailable" })]);
      expect(await search("rau")).toBeGreaterThan(0);
    });
  });

  it("TC-78: tắt công tắc thì ngừng ghi, ngừng học và dùng từ điển gốc; nhân viên vận hành bị từ chối", async () => {
    await searchTimes(QUERY, 5);
    await run();
    expect(await search(QUERY)).toBeGreaterThan(1);

    await update({ enabled: false }, ops).expect(403);
    await request(t.http()).post("/api/admin/search-concepts/run").auth(ops, { type: "bearer" }).expect(403);
    await request(t.http()).get("/api/admin/search-concepts").auth(buyer, { type: "bearer" }).expect(403);
    expect((await update({ enabled: false }).expect(200)).body.enabled).toBe(false);

    const before = (await logs()).length;
    expect(await search(QUERY)).toBe(1);
    expect(await logs()).toHaveLength(before);
    expect(await run()).toEqual({ ran: false, applied: 0, rejected: 0 });

    await update({ enabled: true }).expect(200);
    expect(await search(QUERY)).toBeGreaterThan(1);
  });

  it("quản trị viên gỡ cặp sai; cặp đã gỡ không được thêm lại", async () => {
    await searchTimes(QUERY, 5);
    await run();
    const { id } = await conceptOf(QUERY);
    const remove = (token: string) =>
      request(t.http()).post(`/api/admin/search-concepts/${id}/remove`).auth(token, { type: "bearer" }).send({ reason: "Ghép sai danh mục" });

    await remove(ops).expect(403);
    expect((await remove(owner).expect(200)).body).toMatchObject({ status: "removed", rejectReason: "Ghép sai danh mục" });
    await remove(owner).expect(409);
    expect(await search(QUERY)).toBe(1);

    await searchTimes(QUERY, 5);
    expect(await run()).toEqual({ ran: true, applied: 0, rejected: 0 });
    expect(await conceptOf(QUERY)).toMatchObject({ status: "removed" });
  });

  it("đổi danh sách chặn có hiệu lực ngay ở vòng sau", async () => {
    await update({ blockedTerms: ["tết"] }).expect(200);
    await searchTimes(QUERY, 5);
    await run();
    expect(await conceptOf(QUERY)).toMatchObject({ status: "blocked" });
  });

  it("ghi nhật ký lỗi không làm hỏng tìm kiếm", async () => {
    const spy = jest.spyOn(repo, "addLog").mockRejectedValue(new Error("kho hỏng"));
    try {
      expect(await search("rau")).toBeGreaterThan(0);
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
