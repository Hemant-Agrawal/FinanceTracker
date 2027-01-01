import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import type { Handover, HandoverContent } from '@richebutler/contract';
import type { z } from 'zod';
import type { Config } from '@/config';
import type { Actor } from '@/core/actor';
import type { LoadMail } from '@/core/email-settings';
import * as handover from '@/core/handover';
import { FieldCipher } from '@/core/secrets';
import type { Database } from '@/db/client';
import { fixedAddress } from '@/http/address';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { CONFIG, DATABASE, LOAD_MAIL } from '@/http/tokens';

const Id = () => Param('id', new input.Check(input.uuid));
const Person = () => Param('userId', new input.Check(input.userId));

/** What the family finds when something happens to someone. */
@Controller('api/handover')
export class HandoverController {
  private readonly cipher: FieldCipher;

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) private readonly config: Config,
    @Inject(LOAD_MAIL) private readonly loadMail: LoadMail
  ) {
    this.cipher = new FieldCipher(config.APP_SECRET);
  }

  @Get()
  get(@CurrentActor() actor: Actor): Promise<Handover> {
    return handover.getHandover(this.db, this.cipher, actor);
  }

  @Put('plan')
  @HttpCode(204)
  async savePlan(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.handoverPlanInput)) body: z.infer<typeof input.handoverPlanInput>
  ): Promise<void> {
    await handover.savePlan(this.db, this.cipher, actor, body);
  }

  @Put('notes')
  saveNote(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.handoverNoteInput)) body: z.infer<typeof input.handoverNoteInput>
  ): Promise<{ id: string }> {
    return handover.saveNote(this.db, this.cipher, actor, body);
  }

  @Delete('notes/:id')
  @HttpCode(204)
  async removeNote(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await handover.removeNote(this.db, actor, id);
  }

  /** A POST, because every look is recorded. */
  @Post('preview')
  @HttpCode(200)
  preview(@CurrentActor() actor: Actor): Promise<HandoverContent> {
    return handover.previewHandover(this.db, this.cipher, actor);
  }

  @Put('trustees/:userId')
  @HttpCode(204)
  async trust(
    @CurrentActor() actor: Actor,
    @Person() userId: string,
    @Body(new input.Check(input.handoverTrusteeInput)) body: z.infer<typeof input.handoverTrusteeInput>
  ): Promise<void> {
    await handover.saveTrustee(this.db, actor, userId, body.waitDays);
  }

  @Delete('trustees/:userId')
  @HttpCode(204)
  async untrust(@CurrentActor() actor: Actor, @Person() userId: string): Promise<void> {
    await handover.removeTrustee(this.db, actor, userId);
  }

  @Post('trustees/:userId/answer')
  @HttpCode(204)
  async answer(
    @CurrentActor() actor: Actor,
    @Person() userId: string,
    @Body(new input.Check(input.handoverAnswerInput)) body: z.infer<typeof input.handoverAnswerInput>
  ): Promise<void> {
    await handover.answerHandover(this.db, actor, userId, body.allow);
  }

  @Post('from/:userId/ask')
  @HttpCode(204)
  async ask(@CurrentActor() actor: Actor, @Person() ownerId: string): Promise<void> {
    const mail = await this.loadMail();
    const appUrl = mail?.appUrl ?? fixedAddress(this.config);
    await handover.askForHandover(this.db, actor, ownerId, { appUrl, emailReady: mail !== null });
  }

  @Delete('from/:userId/ask')
  @HttpCode(204)
  async takeBack(@CurrentActor() actor: Actor, @Person() ownerId: string): Promise<void> {
    await handover.takeBackAsk(this.db, actor, ownerId);
  }

  /** A POST, because every look is recorded. */
  @Post('from/:userId/read')
  @HttpCode(200)
  read(@CurrentActor() actor: Actor, @Person() ownerId: string): Promise<HandoverContent> {
    return handover.readHandover(this.db, this.cipher, actor, ownerId);
  }
}
