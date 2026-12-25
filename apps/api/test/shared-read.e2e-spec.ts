import { SharedRead } from "../src/core/shared-read";

function controlled() {
  const pending: { resolve: (v: number) => void; reject: (e: Error) => void }[] = [];
  const load = jest.fn(() => new Promise<number>((resolve, reject) => pending.push({ resolve, reject })));
  return { load, pending, read: new SharedRead(load) };
}
const tick = () => new Promise((resolve) => setImmediate(resolve));

describe("SharedRead", () => {
  it("nhiều lượt gọi khi đang đọc chỉ sinh thêm một lượt đọc, và lượt đó bắt đầu sau khi chúng gọi", async () => {
    const { load, pending, read } = controlled();
    const first = read.get();
    const later = [read.get(), read.get(), read.get()];
    expect(load).toHaveBeenCalledTimes(1);
    pending[0]!.resolve(1);
    expect(await first).toBe(1);
    await tick();
    expect(load).toHaveBeenCalledTimes(2);
    pending[1]!.resolve(2);
    expect(await Promise.all(later)).toEqual([2, 2, 2]);
  });

  it("đọc xong thì lượt gọi sau đọc lại, không giữ kết quả cũ", async () => {
    const { load, pending, read } = controlled();
    const a = read.get();
    pending[0]!.resolve(1);
    await a;
    await tick();
    const b = read.get();
    pending[1]!.resolve(5);
    expect(await b).toBe(5);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("lượt đọc lỗi chỉ báo cho người của lượt đó, lượt kế vẫn chạy", async () => {
    const { pending, read } = controlled();
    const failed = read.get();
    const next = read.get();
    pending[0]!.reject(new Error("mất kết nối"));
    await expect(failed).rejects.toThrow("mất kết nối");
    await tick();
    pending[1]!.resolve(7);
    expect(await next).toBe(7);
  });
});
