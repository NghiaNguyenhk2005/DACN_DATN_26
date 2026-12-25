import type { Metadata } from "next";
import { Breadcrumb } from "@/components/farmery/breadcrumb";
import { TERMS_EFFECTIVE, TERMS_SECTIONS, TERMS_VERSION, type TermsText } from "./content";

export const metadata: Metadata = { title: "Điều khoản dịch vụ" };

function Text({ value }: { value: TermsText }) {
  return (
    <>
      {value.lead && <strong className="text-ink">{value.lead} </strong>}
      {value.text}
    </>
  );
}

/** Điều khoản dịch vụ: mục lục neo theo Điều, nội dung ở `content.ts`. */
export default function TermsPage() {
  return (
    <div className="pb-6 pt-3.5 md:pt-5">
      <Breadcrumb items={[{ label: "Trang chủ", href: "/" }, { label: "Điều khoản dịch vụ" }]} />
      <h1 className="mb-1 mt-2 font-serif text-h1-sm font-bold text-ink md:text-h1">Điều khoản dịch vụ</h1>
      <p className="mb-5 text-small text-muted-foreground">
        Phiên bản {TERMS_VERSION}, hiệu lực từ {TERMS_EFFECTIVE}. Một số kênh và tính năng nêu dưới đây chưa mở trong bản
        hiện tại.
      </p>
      <div className="grid gap-6 lg:grid-cols-[250px_1fr] lg:gap-10">
        <nav aria-label="Mục lục" className="h-fit rounded-panel border border-line p-[18px] lg:sticky lg:top-4">
          <h2 className="mb-2 text-small font-bold text-ink">Mục lục</h2>
          <ol className="flex flex-col gap-1.5 text-small">
            {TERMS_SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="max-w-[760px] text-title leading-[1.7] text-ink-2">
          {TERMS_SECTIONS.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-ten`} className="mb-7 scroll-mt-4">
              <h2 id={`${s.id}-ten`} className="mb-2 text-h2-sm font-bold text-ink">
                {s.title}
              </h2>
              {s.blocks.map((b, i) => {
                if (!("items" in b)) {
                  return (
                    <p key={i} className="mb-3">
                      <Text value={b} />
                    </p>
                  );
                }
                const List = b.ordered ? "ol" : "ul";
                return (
                  <List key={i} className={`mb-3 flex flex-col gap-1.5 pl-5 ${b.ordered ? "list-decimal" : "list-disc"}`}>
                    {b.items.map((item, j) => (
                      <li key={j}>
                        <Text value={item} />
                      </li>
                    ))}
                  </List>
                );
              })}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
