import { Body, Controller, Delete, Get, Headers, HttpCode, Inject, Param, Post } from '@nestjs/common';
import type { BrokerConnection, BrokerReading, DematPreview } from '@richebutler/contract';
import type { z } from 'zod';
import type { Config } from '@/config';
import type { Actor } from '@/core/actor';
import * as brokers from '@/core/brokers';
import { FieldCipher } from '@/core/secrets';
import type { Database } from '@/db/client';
import { addressOf } from '@/http/address';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { ASK_BROKER, CONFIG, DATABASE } from '@/http/tokens';

const Id = () => Param('id', new input.Check(input.uuid));

/** Brokers people read their own shares from. Saved keys are never sent back. */
@Controller('api/brokers')
export class BrokersController {
  private readonly cipher: FieldCipher;

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) private readonly config: Config,
    @Inject(ASK_BROKER) private readonly ask: brokers.AskBroker
  ) {
    this.cipher = new FieldCipher(config.APP_SECRET);
  }

  /** The page brokers send people back to. It has to be entered at the broker in exactly this form. */
  private returnTo = (host: string | undefined) => new URL('/investments/brokers', addressOf(this.config, host)).href;

  @Get()
  list(@CurrentActor() actor: Actor): Promise<BrokerConnection[]> {
    return brokers.listBrokers(this.db, actor);
  }

  @Post()
  connect(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.brokerInput)) body: z.infer<typeof input.brokerInput>
  ): Promise<{ id: string }> {
    return brokers.connectBroker(this.db, this.cipher, actor, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async disconnect(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await brokers.disconnectBroker(this.db, actor, id);
  }

  @Post(':id/login')
  @HttpCode(200)
  login(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Headers('host') host: string | undefined,
    @Body(new input.Check(input.brokerLoginInput)) { state }: z.infer<typeof input.brokerLoginInput>
  ): Promise<{ url: string }> {
    return brokers.brokerLogin(this.db, this.cipher, actor, id, { state, returnTo: this.returnTo(host) });
  }

  @Post(':id/read')
  @HttpCode(200)
  read(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Headers('host') host: string | undefined,
    @Body(new input.Check(input.brokerReadInput)) { pass }: z.infer<typeof input.brokerReadInput>
  ): Promise<BrokerReading> {
    return brokers.readBroker(this.db, this.cipher, this.ask, actor, id, { pass, returnTo: this.returnTo(host) });
  }

  @Post(':id/preview')
  @HttpCode(200)
  preview(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.brokerCountInput)) body: z.infer<typeof input.brokerCountInput>
  ): Promise<DematPreview> {
    return brokers.previewBroker(this.db, actor, id, body);
  }

  @Post(':id/import')
  import(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.brokerCountInput)) body: z.infer<typeof input.brokerCountInput>
  ): Promise<{ id: string; count: number }> {
    return brokers.importBroker(this.db, actor, id, body);
  }
}
