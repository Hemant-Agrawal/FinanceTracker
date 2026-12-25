import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import type { ImportBatch, ImportPreview, ImportResult } from '@financetracker/contract';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import * as imports from '@/core/imports';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { DATABASE } from '@/http/tokens';

/** Bank statements. The file is read in memory and never stored. */
@Controller('api/imports')
export class ImportsController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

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

  @Delete(':id')
  @HttpCode(204)
  async undo(@CurrentActor() actor: Actor, @Param('id', new input.Check(input.uuid)) id: string): Promise<void> {
    await imports.undoImport(this.db, actor, id);
  }
}
