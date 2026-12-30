import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Query } from '@nestjs/common';
import type { CardOverview, RewardCard, RewardCycle, RewardEntry, RewardOffer } from '@richebutler/contract';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import * as rewards from '@/core/rewards';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { DATABASE } from '@/http/tokens';

const Id = (name = 'id') => Param(name, new input.Check(input.uuid));

/** Cashback and points of credit cards. */
@Controller('api/rewards')
export class RewardsController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get()
  list(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.rewardsQuery)) query: z.infer<typeof input.rewardsQuery>
  ): Promise<RewardCard[]> {
    return rewards.listRewards(this.db, actor, query.space, query.today);
  }

  @Get('best')
  best(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.bestCardQuery)) query: z.infer<typeof input.bestCardQuery>
  ): Promise<RewardOffer[]> {
    return rewards.bestCards(this.db, actor, query);
  }

  @Put(':id')
  @HttpCode(204)
  async save(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.rewardPlanInput)) body: z.infer<typeof input.rewardPlanInput>
  ): Promise<void> {
    await rewards.saveRewardPlan(this.db, actor, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await rewards.removeRewardPlan(this.db, actor, id);
  }

  @Get(':id/overview')
  overview(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Query(new input.Check(input.todayOnlyQuery)) query: z.infer<typeof input.todayOnlyQuery>
  ): Promise<CardOverview> {
    return rewards.cardOverview(this.db, actor, id, query.today);
  }

  @Put(':id/terms')
  @HttpCode(204)
  async terms(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.cardTermsInput)) body: z.infer<typeof input.cardTermsInput>
  ): Promise<void> {
    await rewards.saveCardTerms(this.db, actor, id, body);
  }

  @Get(':id/cycles')
  cycles(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Query(new input.Check(input.todayOnlyQuery)) query: z.infer<typeof input.todayOnlyQuery>
  ): Promise<RewardCycle[]> {
    return rewards.listRewardCycles(this.db, actor, id, query.today);
  }

  @Get(':id/entries')
  entries(@CurrentActor() actor: Actor, @Id() id: string): Promise<RewardEntry[]> {
    return rewards.listRewardEntries(this.db, actor, id);
  }

  @Post(':id/entries')
  add(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.rewardEntryInput)) body: z.infer<typeof input.rewardEntryInput>
  ): Promise<{ id: string }> {
    return rewards.addRewardEntry(this.db, actor, id, body);
  }

  @Delete('entries/:id')
  @HttpCode(204)
  async removeEntry(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await rewards.removeRewardEntry(this.db, actor, id);
  }
}
