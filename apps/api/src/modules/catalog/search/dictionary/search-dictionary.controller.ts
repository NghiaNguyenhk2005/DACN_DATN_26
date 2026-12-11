import { Body, Controller, Get, HttpCode, Param, Post, Put, Query } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { CurrentUser } from "../../../../core/current-user.decorator";
import type { AuthUser } from "../../../../core/token.service";
import { SearchDictionaryService } from "./search-dictionary.service";
import type { SearchConcept } from "./search-dictionary.repository";

@Controller("admin")
export class SearchDictionaryController {
  constructor(private readonly dictionary: SearchDictionaryService) {}

  @Get("search-concepts")
  list(@Query("status") status?: SearchConcept["status"]): Promise<SearchConcept[]> {
    return this.dictionary.concepts(status);
  }

  @Post("search-concepts/run")
  @HttpCode(200)
  run(): Promise<Schema<"SearchDictionaryRun">> {
    return this.dictionary.run();
  }

  @Post("search-concepts/:conceptId/remove")
  @HttpCode(200)
  remove(
    @Param("conceptId") conceptId: string,
    @Body() body: { reason: string },
    @CurrentUser() user: AuthUser,
  ): Promise<SearchConcept> {
    return this.dictionary.remove(conceptId, body.reason, user.id);
  }

  @Get("search-dictionary")
  state(): Promise<Schema<"SearchDictionaryState">> {
    return this.dictionary.state();
  }

  @Put("search-dictionary")
  update(@Body() body: Schema<"SearchDictionaryUpdate">, @CurrentUser() user: AuthUser): Promise<Schema<"SearchDictionaryState">> {
    return this.dictionary.update(body, user.id);
  }

  @Post("search-dictionary/alerts/:alertId/acknowledge")
  @HttpCode(204)
  acknowledge(@Param("alertId") alertId: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.dictionary.acknowledge(alertId, user.id);
  }
}
