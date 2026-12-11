import { Controller, Get, Headers, Param, Query } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import type { Category } from "./category.repository";
import type { ProductDetail, ProductSearchResult } from "./product.repository";
import { CatalogService, type TraceView } from "./catalog.service";
import type { ProductSort } from "./product-sort";
import { SearchDictionaryService } from "./search/dictionary/search-dictionary.service";

@Controller()
export class CatalogController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly dictionary: SearchDictionaryService,
  ) {}

  @Get("categories")
  listCategories(): Promise<Category[]> {
    return this.catalog.listCategories();
  }

  @Get("products")
  async searchProducts(
    @Query("q") q?: string,
    @Query("categoryId") categoryId?: string,
    @Query("region") region?: string,
    @Query("cert") cert?: Schema<"CertType">,
    @Query("inStock") inStock?: string | boolean,
    @Query("inSeason") inSeason?: string | boolean,
    @Query("minPrice") minPrice?: string | number,
    @Query("maxPrice") maxPrice?: string | number,
    @Query("sort") sort?: ProductSort,
    @Query("cursor") cursor?: string,
    @Query("limit") limit?: string | number,
    @Headers("x-search-log") searchLog?: string,
  ): Promise<ProductSearchResult> {
    const parseBool = (v: unknown): boolean | undefined => {
      if (v === undefined || v === "") return undefined;
      return String(v) === "true" || v === true;
    };
    const parseNum = (v: unknown): number | undefined => {
      if (v === undefined || v === "") return undefined;
      const parsed = Number(v);
      return Number.isNaN(parsed) ? undefined : parsed;
    };

    const filters = {
      categoryId,
      region,
      cert,
      inStock: parseBool(inStock),
      inSeason: parseBool(inSeason),
      minPrice: parseNum(minPrice),
      maxPrice: parseNum(maxPrice),
    };
    const result = await this.catalog.searchProducts({ q, ...filters, sort, cursor, limit: parseNum(limit) });
    // Chỉ ghi lượt tìm thật: trang đầu, không bộ lọc; bộ đo và test tải gửi X-Search-Log: off.
    const unfiltered = Object.values(filters).every((v) => v === undefined || v === "");
    if (q?.trim() && !cursor && unfiltered && searchLog !== "off") await this.dictionary.recordSearch(q, result.total ?? result.items.length);
    return result;
  }

  @Get("search/suggest")
  suggestSearch(@Query("q") q: string): Promise<Schema<"SearchSuggest">> {
    return this.catalog.suggest(q);
  }

  @Get("products/:productId")
  getProduct(@Param("productId") productId: string): Promise<ProductDetail> {
    return this.catalog.getProduct(productId);
  }

  @Get("public/trace/:traceCode")
  getPublicTrace(@Param("traceCode") traceCode: string): Promise<TraceView> {
    return this.catalog.getPublicTrace(traceCode);
  }
}
