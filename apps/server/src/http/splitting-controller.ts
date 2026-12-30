import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Query } from '@nestjs/common';
import type {
  FriendEntry,
  Friend,
  MoneyMatch,
  Page,
  SharedEntry,
  SplitGroup,
  SplitGroupDetail,
} from '@richebutler/contract';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import * as splitting from '@/core/splitting';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { DATABASE } from '@/http/tokens';

const Id = (name = 'id') => Param(name, new input.Check(input.uuid));

/** Shared expenses and who owes whom, among friends or family. */
@Controller('api/splitting')
export class SplittingController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get('groups')
  groups(@CurrentActor() actor: Actor): Promise<SplitGroup[]> {
    return splitting.listGroups(this.db, actor);
  }

  @Post('groups')
  create(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.groupInput)) body: z.infer<typeof input.groupInput>
  ): Promise<{ id: string }> {
    return splitting.createGroup(this.db, actor, body.name, body.people, body.contactIds);
  }

  @Get('friends')
  friends(@CurrentActor() actor: Actor): Promise<Friend[]> {
    return splitting.listFriends(this.db, actor);
  }

  @Get('between')
  between(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.betweenQuery)) query: z.infer<typeof input.betweenQuery>
  ): Promise<Page<FriendEntry>> {
    return splitting.listBetween(this.db, actor, query.friend, query);
  }

  @Post('with')
  with(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.companyInput)) body: z.infer<typeof input.companyInput>
  ): Promise<{ id: string }> {
    return splitting.groupWith(this.db, actor, body.people, body.contactIds);
  }

  @Get('groups/:id')
  group(@CurrentActor() actor: Actor, @Id() id: string): Promise<SplitGroupDetail> {
    return splitting.getGroup(this.db, actor, id);
  }

  @Delete('groups/:id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await splitting.deleteGroup(this.db, actor, id);
  }

  @Post('groups/:id/people')
  addPerson(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.spaceInput)) body: z.infer<typeof input.spaceInput>
  ): Promise<{ id: string }> {
    return splitting.addPerson(this.db, actor, id, body.name);
  }

  @Delete('groups/:id/people/:personId')
  @HttpCode(204)
  async removePerson(@CurrentActor() actor: Actor, @Id() id: string, @Id('personId') personId: string): Promise<void> {
    await splitting.removePerson(this.db, actor, id, personId);
  }

  @Get('groups/:id/entries')
  entries(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Query(new input.Check(input.pageQuery)) query: z.infer<typeof input.pageQuery>
  ): Promise<Page<SharedEntry>> {
    return splitting.listShared(this.db, actor, id, query);
  }

  @Post('groups/:id/entries')
  add(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.sharedInput)) body: z.infer<typeof input.sharedInput>
  ): Promise<{ id: string }> {
    return splitting.addShared(this.db, actor, id, body);
  }

  @Put('entries/:id')
  @HttpCode(204)
  async update(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.sharedInput)) body: z.infer<typeof input.sharedInput>
  ): Promise<void> {
    await splitting.updateShared(this.db, actor, id, body);
  }

  @Delete('entries/:id')
  @HttpCode(204)
  async delete(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await splitting.setSharedDeleted(this.db, actor, id, true);
  }

  @Post('entries/:id/restore')
  @HttpCode(204)
  async restore(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await splitting.setSharedDeleted(this.db, actor, id, false);
  }

  @Put('entries/:id/money')
  @HttpCode(204)
  async recordMoney(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.ownMoneyInput)) body: z.infer<typeof input.ownMoneyInput>
  ): Promise<void> {
    if ('transactionId' in body) await splitting.recordMatch(this.db, actor, id, body.transactionId);
    else await splitting.recordMoney(this.db, actor, id, body.accountId);
  }

  @Get('entries/:id/matches')
  matches(@CurrentActor() actor: Actor, @Id() id: string): Promise<MoneyMatch[]> {
    return splitting.moneyMatches(this.db, actor, id);
  }

  @Delete('entries/:id/money')
  @HttpCode(204)
  async unrecordMoney(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await splitting.unrecordMoney(this.db, actor, id);
  }
}
