import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import type { CardData, Dashboard, DashboardName } from '@richebutler/contract';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import { cardData } from '@/core/card-data';
import { dashboardInput } from '@/core/dashboard-input';
import * as dashboards from '@/core/dashboards';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { DATABASE } from '@/http/tokens';

const Id = () => Param('id', new input.Check(input.uuid));

@Controller('api/dashboards')
export class DashboardsController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get()
  list(@CurrentActor() actor: Actor): Promise<DashboardName[]> {
    return dashboards.listDashboards(this.db, actor);
  }

  /** The question comes with the request, so a card can be tried before it is saved. */
  @Post('card')
  @HttpCode(200)
  card(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.cardInput)) { card, ...page }: z.infer<typeof input.cardInput>
  ): Promise<CardData> {
    return cardData(this.db, actor, card, page);
  }

  @Get(':id')
  get(@CurrentActor() actor: Actor, @Id() id: string): Promise<Dashboard> {
    return dashboards.getDashboard(this.db, actor, id);
  }

  @Post()
  create(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(dashboardInput)) body: z.infer<typeof dashboardInput>
  ): Promise<{ id: string }> {
    return dashboards.createDashboard(this.db, actor, body);
  }

  @Put(':id')
  save(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.savedDashboard)) body: z.infer<typeof input.savedDashboard>
  ): Promise<{ version: number }> {
    return dashboards.saveDashboard(this.db, actor, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await dashboards.removeDashboard(this.db, actor, id);
  }
}
