import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Query } from '@nestjs/common';
import type { CasPreview, HoldingEntry, PastCas, Portfolio } from '@financetracker/contract';
import type { z } from 'zod';
import type { Config } from '@/config';
import type { Actor } from '@/core/actor';
import * as cas from '@/core/cas-import';
import * as holdings from '@/core/holdings';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { CONFIG, DATABASE } from '@/http/tokens';

/** Mutual funds. The browser opens the PDF, so neither the file nor its password ever arrives here. */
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

  @Get('statements')
  statements(@CurrentActor() actor: Actor): Promise<PastCas[]> {
    return cas.listCas(this.db, actor);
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

  @Delete('statements/:id')
  @HttpCode(204)
  async undo(@CurrentActor() actor: Actor, @Param('id', new input.Check(input.uuid)) id: string): Promise<void> {
    await cas.undoCas(this.db, actor, id);
  }
}
