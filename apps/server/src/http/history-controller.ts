import type { HistoryItem, Page } from '@richebutler/contract';
import { Controller, Get, Inject, Query } from '@nestjs/common';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import { listHistory, listServerHistory } from '@/core/history';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { DATABASE } from '@/http/tokens';

/** Who changed what. It can only be read: the records are written with the changes themselves. */
@Controller('api')
export class HistoryController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get('history')
  list(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.changesQuery)) query: z.infer<typeof input.changesQuery>
  ): Promise<Page<HistoryItem>> {
    return listHistory(this.db, actor, query);
  }

  @Get('admin/history')
  server(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.serverLogQuery)) query: z.infer<typeof input.serverLogQuery>
  ): Promise<Page<HistoryItem>> {
    return listServerHistory(this.db, actor, query);
  }
}
