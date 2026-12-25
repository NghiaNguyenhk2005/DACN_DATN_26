"use client";

import { useMemo } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown } from "lucide-react";
import { sellerField } from "../../certification-form";

export type CategoryOption = { id: string; label: string };
type Item = { value: string; label: string };

/** Ô chọn danh mục gõ để tìm; gửi id danh mục trong trường `categoryId`. */
export function CategoryCombobox({
  id,
  categories,
  onChange,
}: {
  id: string;
  categories: CategoryOption[];
  onChange: (label: string | null) => void;
}) {
  const items = useMemo(() => categories.map((c) => ({ value: c.id, label: c.label })), [categories]);

  return (
    <Combobox.Root items={items} name="categoryId" required autoHighlight onValueChange={(item: Item | null) => onChange(item?.label ?? null)}>
      <div className="relative flex">
        <Combobox.Input id={id} placeholder="Gõ để tìm, ví dụ: dâu" className={`${sellerField} w-full pr-11`} />
        <Combobox.Trigger aria-label="Mở danh sách" className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-2">
          <ChevronDown className="size-4" aria-hidden />
        </Combobox.Trigger>
      </div>
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4} className="z-50">
          <Combobox.Popup className="max-h-72 w-(--anchor-width) min-w-64 overflow-y-auto rounded-card border border-line-strong bg-popover shadow-lg">
            <Combobox.Empty>
              <p className="px-3.5 py-3 text-small text-ink-2">Không có danh mục khớp.</p>
            </Combobox.Empty>
            <Combobox.List>
              {(item: Item) => (
                <Combobox.Item
                  key={item.value}
                  value={item}
                  className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-3.5 py-2 text-title text-ink data-highlighted:bg-surface"
                >
                  {item.label}
                  <Combobox.ItemIndicator>
                    <Check className="size-4 text-primary" aria-hidden />
                  </Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
