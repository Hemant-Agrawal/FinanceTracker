import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import type { AiConnection, AiRequest, NewAiConnection } from '@financetracker/contract';
import type { z } from 'zod';
import type { Config } from '@/config';
import type { Actor } from '@/core/actor';
import * as ai from '@/core/ai';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { CONFIG, DATABASE } from '@/http/tokens';

const Id = () => Param('id', new input.Check(input.uuid));

/** For the person: connecting assistants and deciding about what they ask. The assistants themselves use /mcp. */
@Controller('api/assistants')
export class AssistantsController {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) private readonly config: Config
  ) {}

  @Get()
  list(@CurrentActor() actor: Actor): Promise<AiConnection[]> {
    return ai.listConnections(this.db, actor);
  }

  @Post()
  connect(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.connectionInput)) body: z.infer<typeof input.connectionInput>
  ): Promise<NewAiConnection> {
    return ai.createConnection(this.db, actor, this.config.APP_URL, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async disconnect(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await ai.revokeConnection(this.db, actor, id);
  }

  @Get('requests')
  requests(@CurrentActor() actor: Actor): Promise<AiRequest[]> {
    return ai.listRequests(this.db, actor);
  }

  @Get('waiting')
  async waiting(@CurrentActor() actor: Actor): Promise<{ count: number }> {
    return { count: await ai.countWaiting(this.db, actor) };
  }

  @Post('requests/:id/decide')
  @HttpCode(204)
  async decide(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.decisionInput)) body: z.infer<typeof input.decisionInput>
  ): Promise<void> {
    await ai.decide(this.db, actor, id, body.approve);
  }

  @Post('requests/:id/undo')
  @HttpCode(204)
  async undo(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await ai.undoRequest(this.db, actor, id);
  }
}
