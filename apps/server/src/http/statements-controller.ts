import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Query, Res } from '@nestjs/common';
import type { FilePassword, StatementFile } from '@richebutler/contract';
import type { Response } from 'express';
import type { z } from 'zod';
import type { Config } from '@/config';
import type { Actor } from '@/core/actor';
import { FieldCipher } from '@/core/secrets';
import * as statements from '@/core/statement-files';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { sendFile } from '@/http/tags-controller';
import { CONFIG, DATABASE } from '@/http/tokens';

const Id = () => Param('id', new input.Check(input.uuid));

/** The original files of statements, and the passwords that open them. */
@Controller('api')
export class StatementsController {
  private readonly cipher: FieldCipher;

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) config: Config
  ) {
    this.cipher = new FieldCipher(config.APP_SECRET);
  }

  @Get('statements')
  list(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.statementsQuery)) { account }: z.infer<typeof input.statementsQuery>
  ): Promise<StatementFile[]> {
    return statements.listStatements(this.db, actor, account);
  }

  /** The file itself is the body, see app.ts. */
  @Post('statements')
  keep(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.statementQuery)) query: z.infer<typeof input.statementQuery>,
    @Body() body: unknown
  ): Promise<{ id: string }> {
    const { name, import: batch, holdings, account } = query;
    const link = batch ? { import: batch } : holdings ? { holdings } : { account: account! };
    const data = Buffer.isBuffer(body) ? body : Buffer.alloc(0);
    return statements.keepStatement(this.db, this.cipher, actor, link, { name, data });
  }

  @Get('statements/:id')
  async file(@CurrentActor() actor: Actor, @Id() id: string, @Res() response: Response): Promise<void> {
    sendFile(response, await statements.readStatementFile(this.db, this.cipher, actor, id));
  }

  @Delete('statements/:id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await statements.removeStatement(this.db, actor, id);
  }

  @Get('transactions/:id/statement')
  async ofTransaction(
    @CurrentActor() actor: Actor,
    @Id() id: string
  ): Promise<{ statement: Awaited<ReturnType<typeof statements.statementOf>> }> {
    return { statement: await statements.statementOf(this.db, actor, id) };
  }

  @Get('file-passwords')
  passwords(@CurrentActor() actor: Actor): Promise<FilePassword[]> {
    return statements.listPasswords(this.db, this.cipher, actor);
  }

  /** A POST, so that no browser or proxy keeps the answer. */
  @Post('file-passwords/open')
  @HttpCode(200)
  open(@CurrentActor() actor: Actor): Promise<{ id: string; password: string }[]> {
    return statements.openPasswords(this.db, this.cipher, actor);
  }

  @Post('file-passwords')
  save(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.filePasswordInput)) body: z.infer<typeof input.filePasswordInput>
  ): Promise<{ id: string }> {
    return statements.savePassword(this.db, this.cipher, actor, body);
  }

  @Delete('file-passwords/:id')
  @HttpCode(204)
  async forget(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await statements.removePassword(this.db, actor, id);
  }
}
