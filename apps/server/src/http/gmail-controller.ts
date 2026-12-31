import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, StreamableFile } from '@nestjs/common';
import type { GmailConnection, MailedStatement, StatementDoubt } from '@richebutler/contract';
import type { z } from 'zod';
import type { Config } from '@/config';
import type { Actor } from '@/core/actor';
import * as core from '@/core/gmail';
import { FieldCipher } from '@/core/secrets';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { CONFIG, DATABASE, GMAIL } from '@/http/tokens';

const Id = () => Param('id', new input.Check(input.uuid));

/** Someone's own Gmail, and the investment statements found in it. */
@Controller('api/gmail')
export class GmailController {
  private readonly cipher: FieldCipher;

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) private readonly config: Config,
    @Inject(GMAIL) private readonly gmail: core.Gmail
  ) {
    this.cipher = new FieldCipher(config.APP_SECRET);
  }

  @Get()
  async get(@CurrentActor() actor: Actor): Promise<{ connection: GmailConnection | null }> {
    return { connection: await core.getGmail(this.db, actor) };
  }

  @Post()
  @HttpCode(200)
  start(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.gmailInput)) body: z.infer<typeof input.gmailInput>
  ): Promise<{ url: string }> {
    return core.startGmail(this.db, this.cipher, actor, body);
  }

  @Post('finish')
  @HttpCode(204)
  async finish(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.gmailAnswer)) body: z.infer<typeof input.gmailAnswer>
  ): Promise<void> {
    await core.finishGmail(this.db, this.cipher, this.gmail, actor, body.address);
  }

  @Post('sync')
  @HttpCode(204)
  async sync(@CurrentActor() actor: Actor): Promise<void> {
    await core.syncMine(this.db, this.cipher, this.gmail, actor);
  }

  @Delete()
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor): Promise<void> {
    await core.removeGmail(this.db, this.cipher, this.gmail, actor);
  }

  @Get('statements')
  statements(@CurrentActor() actor: Actor): Promise<MailedStatement[]> {
    return core.listMailedStatements(this.db, actor);
  }

  /** The PDF, still protected by its password. The browser opens it. */
  @Get('statements/:id/file')
  async file(@CurrentActor() actor: Actor, @Id() id: string): Promise<StreamableFile> {
    const file = await core.fetchStatement(this.db, this.cipher, this.gmail, actor, id);
    return new StreamableFile(file, { type: 'application/octet-stream', disposition: 'attachment' });
  }

  @Post('statements/:id/read')
  @HttpCode(200)
  read(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.dematRows)) body: z.infer<typeof input.dematRows>
  ): Promise<{ status: 'imported' | 'held'; doubts: StatementDoubt[] }> {
    return core.readStatement(this.db, actor, this.config.APP_SECRET, id, body.rows);
  }

  @Post('statements/:id/close')
  @HttpCode(204)
  async close(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.closeStatementInput)) body: z.infer<typeof input.closeStatementInput>
  ): Promise<void> {
    await core.closeStatement(this.db, actor, id, body.imported);
  }
}
