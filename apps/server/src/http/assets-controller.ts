import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Query } from '@nestjs/common';
import type { Asset, AssetValue } from '@financetracker/contract';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import * as assets from '@/core/assets';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { DATABASE } from '@/http/tokens';

const Id = () => Param('id', new input.Check(input.uuid));

/** Deposits, provident funds, pension and gold, whose value is typed in by hand. */
@Controller('api/assets')
export class AssetsController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get()
  list(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.spaceQuery)) query: z.infer<typeof input.spaceQuery>
  ): Promise<Asset[]> {
    return assets.listAssets(this.db, actor, query.space);
  }

  @Post()
  create(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.assetInput)) body: z.infer<typeof input.assetInput>
  ): Promise<{ accountId: string }> {
    return assets.createAsset(this.db, actor, body);
  }

  @Put(':id')
  @HttpCode(204)
  async update(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.assetDetailsInput)) body: z.infer<typeof input.assetDetailsInput>
  ): Promise<void> {
    await assets.updateAsset(this.db, actor, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await assets.removeAsset(this.db, actor, id);
  }

  @Get(':id/values')
  values(@CurrentActor() actor: Actor, @Id() id: string): Promise<AssetValue[]> {
    return assets.listAssetValues(this.db, actor, id);
  }

  @Post(':id/values')
  @HttpCode(204)
  async setValue(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.assetValueInput)) body: z.infer<typeof input.assetValueInput>
  ): Promise<void> {
    await assets.setAssetValue(this.db, actor, id, body);
  }

  @Delete(':id/values/:date')
  @HttpCode(204)
  async removeValue(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Param('date', new input.Check(input.isoDay)) date: string
  ): Promise<void> {
    await assets.removeAssetValue(this.db, actor, id, date);
  }

  @Post(':id/close')
  @HttpCode(204)
  async close(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.closeInput)) body: z.infer<typeof input.closeInput>
  ): Promise<void> {
    await assets.closeAsset(this.db, actor, id, body);
  }

  @Post(':id/reopen')
  @HttpCode(204)
  async reopen(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await assets.reopenAsset(this.db, actor, id);
  }
}
