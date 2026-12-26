import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Put, Query } from '@nestjs/common';
import type { Budget, NetWorth, UsualSpending } from '@financetracker/contract';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import * as budgets from '@/core/budgets';
import { getNetWorth } from '@/core/net-worth';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { DATABASE } from '@/http/tokens';

@Controller('api')
export class BudgetsController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get('budgets')
  list(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.todayQuery)) query: z.infer<typeof input.todayQuery>
  ): Promise<Budget[]> {
    return budgets.listBudgets(this.db, actor, query.space, query.today);
  }

  @Get('budgets/usual')
  usual(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.usualQuery)) query: z.infer<typeof input.usualQuery>
  ): Promise<UsualSpending[]> {
    return budgets.usualSpending(this.db, actor, query.space, query.today);
  }

  @Put('budgets')
  set(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.budgetInput)) body: z.infer<typeof input.budgetInput>
  ): Promise<{ id: string }> {
    return budgets.setBudget(this.db, actor, body);
  }

  @Delete('budgets/:id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Param('id', new input.Check(input.uuid)) id: string): Promise<void> {
    await budgets.removeBudget(this.db, actor, id);
  }

  @Get('net-worth')
  netWorth(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.spaceQuery)) query: z.infer<typeof input.spaceQuery>
  ): Promise<NetWorth> {
    return getNetWorth(this.db, actor, query.space);
  }
}
