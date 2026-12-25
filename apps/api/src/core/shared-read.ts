/**
 * Gộp các lượt đọc giống nhau tới cùng lúc. Lượt đang chạy không nhận thêm người chờ: ai tới sau dùng chung lượt kế tiếp,
 * nên kết quả luôn được đọc sau thời điểm gọi. Kết quả dùng chung, bên nhận không được sửa.
 */
export class SharedRead<T> {
  private running: Promise<T> | null = null;
  private next: Promise<T> | null = null;

  constructor(private readonly load: () => Promise<T>) {}

  get(): Promise<T> {
    if (!this.running) return this.start();
    this.next ??= this.running.then(() => undefined, () => undefined).then(() => {
      this.next = null;
      return this.start();
    });
    return this.next;
  }

  private start(): Promise<T> {
    const run: Promise<T> = this.load().finally(() => {
      if (this.running === run) this.running = null;
    });
    this.running = run;
    return run;
  }
}
