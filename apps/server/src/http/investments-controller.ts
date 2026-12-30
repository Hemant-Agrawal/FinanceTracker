import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Query } from '@nestjs/common';
import type {
  CasPreview,
  DematPreview,
  DematStatement,
  HoldingEntry,
  PastHoldingImport,
  Portfolio,
  TradePreview,
  TaxEstimate,
} from '@richebutler/contract';
import type { z } from 'zod';
import type { Config } from '@/config';
import type { Actor } from '@/core/actor';
import * as cas from '@/core/cas-import';
import * as demat from '@/core/demat-import';
import { listHoldingImports, undoHoldingImport } from '@/core/holding-imports';
import * as holdings from '@/core/holdings';
import * as stocks from '@/core/stock-import';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { CONFIG, DATABASE } from '@/http/tokens';

/** Mutual funds and stocks. The browser opens a CAS, so neither the PDF nor its password ever arrives here. */
@Controller('api/investments')
export class InvestmentsController {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) private readonly config: Config
  ) {}

  @Get()
  portfolio(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.spaceQuery)) query: z.infer<typeof input.spaceQuery>
  ): Promise<Portfolio> {
    return holdings.getPortfolio(this.db, actor, query.space);
  }

  @Get('holdings/:id')
  entries(@CurrentActor() actor: Actor, @Param('id', new input.Check(input.uuid)) id: string): Promise<HoldingEntry[]> {
    return holdings.listHoldingEntries(this.db, actor, id);
  }

  @Get('holdings/:id/tax')
  tax(
    @CurrentActor() actor: Actor,
    @Param('id', new input.Check(input.uuid)) id: string,
    @Query(new input.Check(input.taxQuery)) { today, ...query }: z.infer<typeof input.taxQuery>
  ): Promise<TaxEstimate> {
    return holdings.holdingTax(this.db, actor, id, today, query);
  }

  @Get('statements')
  statements(@CurrentActor() actor: Actor): Promise<PastHoldingImport[]> {
    return listHoldingImports(this.db, actor, 'fund');
  }

  @Post('statements/preview')
  @HttpCode(200)
  preview(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.casInput)) body: z.infer<typeof input.casInput>
  ): Promise<CasPreview> {
    return cas.previewCas(this.db, actor, this.config.APP_SECRET, body);
  }

  @Post('statements')
  run(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.casImportInput)) body: z.infer<typeof input.casImportInput>
  ): Promise<{ id: string; funds: number; entries: number }> {
    return cas.importCas(this.db, actor, this.config.APP_SECRET, body);
  }

  @Post('statements/demat/read')
  @HttpCode(200)
  readDemat(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.dematRows)) body: z.infer<typeof input.dematRows>
  ): Promise<DematStatement> {
    return demat.readDemat(this.db, actor, body.rows);
  }

  @Post('statements/demat/preview')
  @HttpCode(200)
  previewDemat(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.dematInput)) body: z.infer<typeof input.dematInput>
  ): Promise<DematPreview> {
    return demat.previewDemat(this.db, actor, body);
  }

  @Post('statements/demat')
  importDemat(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.dematInput)) body: z.infer<typeof input.dematInput>
  ): Promise<{ id: string; count: number }> {
    return demat.importDemat(this.db, actor, body);
  }

  @Get('trades')
  trades(@CurrentActor() actor: Actor): Promise<PastHoldingImport[]> {
    return listHoldingImports(this.db, actor, 'stock');
  }

  @Post('trades/preview')
  @HttpCode(200)
  previewTrades(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.tradesInput)) body: z.infer<typeof input.tradesInput>
  ): Promise<TradePreview> {
    return stocks.previewTrades(this.db, actor, body);
  }

  @Post('trades')
  importTrades(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.tradesImportInput)) body: z.infer<typeof input.tradesImportInput>
  ): Promise<{ id: string; stocks: number; trades: number }> {
    return stocks.importTrades(this.db, actor, body);
  }

  @Post('entries')
  add(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.handInput)) body: z.infer<typeof input.handInput>
  ): Promise<{ holdingId: string }> {
    return stocks.addHandEntry(this.db, actor, body.target, body.entry);
  }

  @Delete('holdings/:id/entries/:entryId')
  @HttpCode(204)
  async remove(
    @CurrentActor() actor: Actor,
    @Param('id', new input.Check(input.uuid)) id: string,
    @Param('entryId', new input.Check(input.uuid)) entryId: string
  ): Promise<void> {
    await stocks.removeHandEntry(this.db, actor, id, entryId);
  }

  @Put('prices')
  @HttpCode(204)
  async prices(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.pricesInput)) body: z.infer<typeof input.pricesInput>
  ): Promise<void> {
    await stocks.setPrices(this.db, actor, body.date, body.prices);
  }

  @Delete('imports/:id')
  @HttpCode(204)
  async undo(@CurrentActor() actor: Actor, @Param('id', new input.Check(input.uuid)) id: string): Promise<void> {
    await undoHoldingImport(this.db, actor, id);
  }
}
