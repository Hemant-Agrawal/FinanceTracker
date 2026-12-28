import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import type { VaultAccess, VaultFields, VaultItem } from '@financetracker/contract';
import type { z } from 'zod';
import type { Config } from '@/config';
import type { Actor } from '@/core/actor';
import { FieldCipher } from '@/core/secrets';
import * as vault from '@/core/vault';
import type { Database } from '@/db/client';
import { CurrentActor } from '@/http/guards';
import * as input from '@/http/input';
import { CONFIG, DATABASE } from '@/http/tokens';

const Id = () => Param('id', new input.Check(input.uuid));

/** Bank details and cards. Stored encrypted, and shown in full only one at a time, on request. */
@Controller('api/vault')
export class VaultController {
  private readonly cipher: FieldCipher;
  private readonly emailReady: boolean;

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) config: Config
  ) {
    this.cipher = new FieldCipher(config.APP_SECRET);
    this.emailReady = Boolean(config.SMTP_URL && config.SMTP_FROM);
  }

  @Get()
  list(@CurrentActor() actor: Actor): Promise<VaultItem[]> {
    return vault.listVault(this.db, this.cipher, actor);
  }

  @Post()
  add(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.vaultInput)) body: z.infer<typeof input.vaultInput>
  ): Promise<{ id: string }> {
    return vault.saveVaultItem(this.db, this.cipher, actor, null, body);
  }

  @Put(':id')
  @HttpCode(204)
  async change(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.vaultInput)) body: z.infer<typeof input.vaultInput>
  ): Promise<void> {
    await vault.saveVaultItem(this.db, this.cipher, actor, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await vault.deleteVaultItem(this.db, actor, id);
  }

  /** A POST, because every look is recorded. */
  @Post(':id/reveal')
  @HttpCode(200)
  reveal(@CurrentActor() actor: Actor, @Id() id: string): Promise<VaultFields> {
    return vault.revealVaultItem(this.db, this.cipher, actor, id, this.emailReady);
  }

  @Put(':id/shares')
  @HttpCode(204)
  async share(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.vaultSharesInput)) body: z.infer<typeof input.vaultSharesInput>
  ): Promise<void> {
    await vault.shareVaultItem(this.db, actor, id, body.shares);
  }

  @Get(':id/access')
  access(@CurrentActor() actor: Actor, @Id() id: string): Promise<VaultAccess[]> {
    return vault.listVaultAccess(this.db, actor, id);
  }
}
