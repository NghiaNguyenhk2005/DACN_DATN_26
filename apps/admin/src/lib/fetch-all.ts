type CursorPage<T> = { items: T[]; nextCursor?: string | null };

/** Đọc hết các trang của một danh sách phân trang theo cursor. */
export async function fetchAll<T>(load: (cursor: string | undefined) => Promise<CursorPage<T>>): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await load(cursor);
    items.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return items;
}
