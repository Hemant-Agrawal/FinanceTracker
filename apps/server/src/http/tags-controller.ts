import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Patch, Post, Put, Query, Res } from '@nestjs/common';
import type { Attachment, Tag } from '@richebutler/contract';
import type { Response } from 'express';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import * as attachments from '@/core/attachments';
import * as tags from '@/core/tags';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { DATABASE } from '@/http/tokens';

const Id = () => Param('id', new input.Check(input.uuid));

/** Sends a file so that a browser shows or saves it, and never runs anything in it. */
export function sendFile(response: Response, file: { name: string; type: string; data: Buffer }): void {
  // Only pictures are shown. A PDF is saved instead, because its viewer does not work with the strict rules below.
  const how = file.type.startsWith('image/') ? 'inline' : 'attachment';
  response.setHeader('Content-Type', file.type);
  response.setHeader('Content-Disposition', `${how}; filename*=UTF-8''${encodeURIComponent(file.name)}`);
  response.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.end(file.data);
}

/** Tags, and files kept with a transaction. */
@Controller('api')
export class TagsController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get('tags')
  list(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.spaceQuery)) query: z.infer<typeof input.spaceQuery>
  ): Promise<Tag[]> {
    return tags.listTags(this.db, actor, query.space);
  }

  @Patch('tags/:id')
  @HttpCode(204)
  async rename(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.tagInput)) body: z.infer<typeof input.tagInput>
  ): Promise<void> {
    await tags.renameTag(this.db, actor, id, body.name);
  }

  @Delete('tags/:id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await tags.removeTag(this.db, actor, id);
  }

  @Put('transactions/:id/tags')
  @HttpCode(204)
  async set(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.tagsInput)) body: z.infer<typeof input.tagsInput>
  ): Promise<void> {
    await tags.setTags(this.db, actor, id, body.tags);
  }

  @Get('transactions/:id/files')
  files(@CurrentActor() actor: Actor, @Id() id: string): Promise<Attachment[]> {
    return attachments.listAttachments(this.db, actor, id);
  }

  /** The file itself is the body, see app.ts. */
  @Post('transactions/:id/files')
  addFile(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Query(new input.Check(input.fileQuery)) { name }: z.infer<typeof input.fileQuery>,
    @Body() body: unknown
  ): Promise<{ id: string }> {
    const data = Buffer.isBuffer(body) ? body : Buffer.alloc(0);
    return attachments.addAttachment(this.db, actor, id, { name, data });
  }

  @Get('files/:id')
  async file(@CurrentActor() actor: Actor, @Id() id: string, @Res() response: Response): Promise<void> {
    sendFile(response, await attachments.readAttachment(this.db, actor, id));
  }

  @Delete('files/:id')
  @HttpCode(204)
  async removeFile(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await attachments.removeAttachment(this.db, actor, id);
  }
}
