import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import type { ApiKey, NewApiKey } from '@richebutler/contract';
import type { z } from 'zod';
import type { Config } from '@/config';
import type { Actor } from '@/core/actor';
import * as keys from '@/core/api-keys';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { CONFIG, DATABASE } from '@/http/tokens';

/** For the person: making and removing keys. The programs that use them go to /api/v1. */
@Controller('api/api-keys')
export class ApiKeysController {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) private readonly config: Config
  ) {}

  @Get()
  list(@CurrentActor() actor: Actor): Promise<ApiKey[]> {
    return keys.listApiKeys(this.db, actor);
  }

  @Post()
  create(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.apiKeyInput)) body: z.infer<typeof input.apiKeyInput>
  ): Promise<NewApiKey> {
    return keys.createApiKey(this.db, actor, this.config.APP_URL, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Param('id', new input.Check(input.uuid)) id: string): Promise<void> {
    await keys.removeApiKey(this.db, actor, id);
  }
}
