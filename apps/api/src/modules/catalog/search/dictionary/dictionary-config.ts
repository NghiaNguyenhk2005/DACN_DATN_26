/** Tham số của từ điển tìm kiếm tự bổ sung (FR12.4). */
export const DICTIONARY_RULES = {
  /** Cửa sổ gom câu tìm, tính bằng ngày. */
  windowDays: 7,
  /** Câu trả không quá số này được coi là "ít kết quả". */
  lowResultMax: 2,
  /** Câu xuất hiện ít nhất bấy nhiêu lần mới được xét. */
  candidateRepeats: 2,
  /** Ràng buộc: số lần lặp tối thiểu để tự áp dụng. */
  minRepeats: 5,
  /** Ràng buộc: số khái niệm tự thêm tối đa mỗi ngày. */
  dailyQuota: 5,
  /** Ràng buộc: cosine tối thiểu với sản phẩm gần nhất; với BGE-M3, câu ngoài danh mục hầu hết đạt dưới mức này. */
  minSimilarity: 0.45,
  /** Số láng giềng dùng để chọn danh mục đích. */
  neighbors: 5,
  logRetentionDays: 30,
  runIntervalMs: 24 * 3600 * 1000,
  /** Cảnh báo khi tỷ lệ câu rỗng hôm nay gấp bấy nhiêu lần trung bình cửa sổ trước. */
  spikeFactor: 2,
  spikeMinSearches: 20,
  /** Tỷ lệ rỗng dưới mức này thì không cảnh báo dù tăng gấp nhiều lần. */
  spikeFloor: 0.2,
};

export const DEFAULT_BLOCKED_TERMS = ["sex", "cờ bạc", "cá độ", "ma túy", "vay tiền"];
