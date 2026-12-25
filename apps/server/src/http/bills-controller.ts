import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Query } from '@nestjs/common';
import type { Bill, Transaction } from '@financetracker/contract';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import * as bills from '@/core/bills';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { DATABASE } from '@/http/tokens';

const Id = () => Param('id', new input.Check(input.uuid));

@Controller('api/bills')
export class BillsController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get()
  list(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.spaceQuery)) query: z.infer<typeof input.spaceQuery>
  ): Promise<Bill[]> {
    return bills.listBills(this.db, actor, query.space);
  }

  @Post()
  async create(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.billInput)) body: z.infer<typeof input.billInput>
  ): Promise<{ id: string }> {
    return { id: await bills.createBill(this.db, actor, body) };
  }

  @Put(':id')
  @HttpCode(204)
  async update(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.billInput)) body: z.infer<typeof input.billInput>
  ): Promise<void> {
    await bills.updateBill(this.db, actor, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await bills.setBillRemoved(this.db, actor, id, true);
  }

  @Post(':id/restore')
  @HttpCode(204)
  async restore(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await bills.setBillRemoved(this.db, actor, id, false);
  }

  /** Transactions already in the ledger that look like the next payment. */
  @Get(':id/matches')
  matches(
    @CurrentActor() actor: Actor,
    @Id() id: string
  ): Promise<Pick<Transaction, 'id' | 'date' | 'description' | 'amount'>[]> {
    return bills.findMatches(this.db, actor, id);
  }

  @Post(':id/pay')
  @HttpCode(204)
  async pay(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.paymentInput)) body: z.infer<typeof input.paymentInput>
  ): Promise<void> {
    await bills.payBill(this.db, actor, id, body);
  }

  @Post(':id/skip')
  @HttpCode(204)
  async skip(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.dueDateInput)) body: z.infer<typeof input.dueDateInput>
  ): Promise<void> {
    await bills.skipPayment(this.db, actor, id, body.dueDate);
  }

  @Post(':id/undo')
  @HttpCode(204)
  async undo(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.dueDateInput)) body: z.infer<typeof input.dueDateInput>
  ): Promise<void> {
    await bills.undoPayment(this.db, actor, id, body.dueDate);
  }
}
