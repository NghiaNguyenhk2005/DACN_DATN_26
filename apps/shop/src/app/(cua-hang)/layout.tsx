import { AnnouncementBar } from "@/components/farmery/announcement-bar";
import { BuyerOnly } from "@/components/farmery/buyer-only";
import { CategoryNav } from "@/components/farmery/category-nav";
import { SiteFooter } from "@/components/farmery/site-footer";
import { SiteHeader } from "@/components/farmery/site-header";
import { getCategories, getDeliverySettings } from "@/lib/data";
import { categoryHref } from "@/lib/slug";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  // Lỗi tải danh mục không được làm hỏng cả layout: thanh danh mục để trống, trang tự báo lỗi của nó.
  const [categories, settings] = await Promise.all([
    getCategories().catch(() => []),
    getDeliverySettings().catch(() => null),
  ]);
  const nav = categories.map((c) => ({ label: c.name, href: categoryHref(c) }));

  return (
    <>
      <BuyerOnly>
        <AnnouncementBar settings={settings} />
      </BuyerOnly>
      <SiteHeader />
      <BuyerOnly>
        <CategoryNav items={nav} />
      </BuyerOnly>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 md:px-12">{children}</main>
      <BuyerOnly>
        <SiteFooter categories={nav} />
      </BuyerOnly>
    </>
  );
}
