import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import type {
  ImportBatch,
  ImportPreview,
  ImportResult,
  FileReader,
  ReadResult,
  ScanPage,
  WalletCheck,
  WalletFile,
} from '@richebutler/contract';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import type { Config } from '@/config';
import { CoreError } from '@/core/errors';
import * as reader from '@/core/file-reader';
import * as imports from '@/core/imports';
import { FieldCipher } from '@/core/secrets';
import * as wallet from '@/core/wallet-import';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { ASK_MODEL, CONFIG, DATABASE, SCANNER } from '@/http/tokens';
import { Limiter } from '@/http/limits';
import type { Scanner } from '@/scanner';

/** Bank statements. These get only the rows. The file itself goes to statements-controller.ts. */
@Controller('api/imports')
export class ImportsController {
  private readonly cipher: FieldCipher;
  /** Each part costs whoever pays for the model. */
  private readonly limiter = new Limiter(30);

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) config: Config,
    @Inject(ASK_MODEL) private readonly askModel: reader.AskModel,
    @Inject(SCANNER) private readonly scanner: Scanner
  ) {
    this.cipher = new FieldCipher(config.APP_SECRET);
  }

  @Get('reader')
  async reader(@CurrentActor() actor: Actor): Promise<{ reader: FileReader | null; canScan: boolean }> {
    return { reader: await reader.getReader(this.db, actor), canScan: await this.scanner.isThere() };
  }

  /** Text recognition on the server's own computers. Nothing is stored, and it says nothing about anyone's money. */
  @Post('scan')
  @HttpCode(200)
  scan(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.scanInput)) body: z.infer<typeof input.scanInput>
  ): Promise<ScanPage> {
    if (!this.limiter.allows(actor.userId)) throw new CoreError('conflict', 'That was a lot at once. Wait a minute.');
    return this.scanner.read(body.picture);
  }

  @Post('read')
  @HttpCode(200)
  readPart(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.readPartInput)) body: z.infer<typeof input.readPartInput>
  ): Promise<ReadResult> {
    if (!this.limiter.allows(actor.userId)) throw new CoreError('conflict', 'That was a lot at once. Wait a minute.');
    return reader.readPart(this.db, this.cipher, this.askModel, actor, body);
  }

  @Get()
  list(@CurrentActor() actor: Actor): Promise<ImportBatch[]> {
    return imports.listImports(this.db, actor);
  }

  @Post('preview')
  @HttpCode(200)
  preview(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.previewInput)) body: z.infer<typeof input.previewInput>
  ): Promise<ImportPreview> {
    return imports.previewImport(this.db, actor, body);
  }

  @Post()
  run(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.importInput)) body: z.infer<typeof input.importInput>
  ): Promise<ImportResult> {
    return imports.runImport(this.db, actor, body);
  }

  @Post('wallet/read')
  @HttpCode(200)
  readWallet(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.walletFileInput)) body: z.infer<typeof input.walletFileInput>
  ): Promise<WalletFile> {
    return wallet.readWallet(this.db, actor, body);
  }

  @Post('wallet/check')
  @HttpCode(200)
  checkWallet(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.walletChoices)) body: z.infer<typeof input.walletChoices>
  ): Promise<WalletCheck> {
    return wallet.checkWallet(this.db, actor, body);
  }

  @Post('wallet')
  importWallet(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.walletInput)) body: z.infer<typeof input.walletInput>
  ): Promise<ImportResult> {
    return wallet.importWallet(this.db, actor, body);
  }

  /** For adding by hand. A POST, so what people type does not end up in the logs of a proxy. */
  @Post('suggest')
  @HttpCode(200)
  async suggest(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.suggestInput)) { spaceId, ...body }: z.infer<typeof input.suggestInput>
  ): Promise<{ category: string | null }> {
    return { category: await imports.suggestCategory(this.db, actor, spaceId, body) };
  }

  @Delete(':id')
  @HttpCode(204)
  async undo(@CurrentActor() actor: Actor, @Param('id', new input.Check(input.uuid)) id: string): Promise<void> {
    await imports.undoImport(this.db, actor, id);
  }
}
