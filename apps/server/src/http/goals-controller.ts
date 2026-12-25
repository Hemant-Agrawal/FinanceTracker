import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Query } from '@nestjs/common';
import type { Goal, GoalEntry } from '@financetracker/contract';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import * as goals from '@/core/goals';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { DATABASE } from '@/http/tokens';

const Id = (name = 'id') => Param(name, new input.Check(input.uuid));

/** Saving towards something, alone or together. */
@Controller('api/goals')
export class GoalsController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get()
  list(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.todayQuery)) query: z.infer<typeof input.todayQuery>
  ): Promise<Goal[]> {
    return goals.listGoals(this.db, actor, query.space, query.today);
  }

  @Post()
  create(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.newGoalInput)) body: z.infer<typeof input.newGoalInput>
  ): Promise<{ id: string }> {
    return goals.createGoal(this.db, actor, body);
  }

  @Put(':id')
  @HttpCode(204)
  async update(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.goalInput)) body: z.infer<typeof input.goalInput>
  ): Promise<void> {
    await goals.updateGoal(this.db, actor, id, body);
  }

  @Put(':id/finished')
  @HttpCode(204)
  async finish(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.finishedInput)) body: z.infer<typeof input.finishedInput>
  ): Promise<void> {
    await goals.finishGoal(this.db, actor, id, body.finished);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await goals.deleteGoal(this.db, actor, id);
  }

  @Get(':id/entries')
  entries(@CurrentActor() actor: Actor, @Id() id: string): Promise<GoalEntry[]> {
    return goals.listGoalEntries(this.db, actor, id);
  }

  @Post(':id/entries')
  @HttpCode(204)
  async addEntry(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.goalEntryInput)) body: z.infer<typeof input.goalEntryInput>
  ): Promise<void> {
    await goals.addGoalEntry(this.db, actor, id, body);
  }

  @Delete(':id/entries/:entryId')
  @HttpCode(204)
  async removeEntry(@CurrentActor() actor: Actor, @Id() id: string, @Id('entryId') entryId: string): Promise<void> {
    await goals.removeGoalEntry(this.db, actor, id, entryId);
  }
}
