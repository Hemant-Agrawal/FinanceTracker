import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Patch, Post, Put, Query } from '@nestjs/common';
import type {
  EmailSetup,
  EmailTemplate,
  Feature,
  Notification,
  OpenLink,
  Page,
  Person,
  ServerInfo,
  UpdateInfo,
} from '@richebutler/contract';
import { hashPassword } from 'better-auth/crypto';
import { sql } from 'drizzle-orm';
import type { z } from 'zod';
import type { Config } from '@/config';
import type { Actor } from '@/core/actor';
import { createLogin } from '@/core/access';
import { requireAdmin } from '@/core/admin';
import { CoreError } from '@/core/errors';
import * as email from '@/core/email-settings';
import * as templates from '@/core/email-templates';
import * as features from '@/core/features';
import * as reader from '@/core/file-reader';
import { FieldCipher } from '@/core/secrets';
import * as notifications from '@/core/notifications';
import * as people from '@/core/people';
import { addPushDevice, removePushDevice } from '@/core/push';
import type { Database } from '@/db/client';
import { CurrentActor, CurrentSession } from '@/http/guards';
import * as input from '@/http/input';
import { ASK_MODEL, CONFIG, CONNECT_MAIL, DATABASE, JOBS, LOAD_MAIL, LOAD_RELEASES } from '@/http/tokens';
import type { Jobs } from '@/jobs';
import { pushKeys } from '@/push';
import { checkNow, updateInfo, type LoadReleases } from '@/updates';
import { version } from '../../package.json';

const UserId = () => Param('userId', new input.Check(input.userId));
const Id = () => Param('id', new input.Check(input.uuid));

@Controller('api/notifications')
export class NotificationsController {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) private readonly config: Config
  ) {}

  @Get()
  list(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.notificationQuery)) query: z.infer<typeof input.notificationQuery>
  ): Promise<Page<Notification>> {
    return notifications.listNotifications(this.db, actor, {
      unreadOnly: query.unread,
      page: query.page,
      pageSize: query.pageSize,
    });
  }

  @Get('unread')
  async unread(@CurrentActor() actor: Actor): Promise<{ count: number }> {
    return { count: await notifications.countUnread(this.db, actor) };
  }

  @Post('read-all')
  @HttpCode(204)
  async readAll(@CurrentActor() actor: Actor): Promise<void> {
    await notifications.setRead(this.db, actor, true);
  }

  @Put('muted')
  @HttpCode(204)
  async mute(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.mutedInput)) body: z.infer<typeof input.mutedInput>
  ): Promise<void> {
    await notifications.setMuted(this.db, actor, body.muted);
  }

  /** Browsers accept messages only from the server whose key they were given. */
  @Get('push')
  pushKey(): { publicKey: string } {
    return { publicKey: pushKeys(this.config.APP_SECRET).publicKey };
  }

  @Put('push')
  @HttpCode(204)
  async addDevice(
    @CurrentActor() actor: Actor,
    @CurrentSession() sessionId: string,
    @Body(new input.Check(input.pushDeviceInput)) body: z.infer<typeof input.pushDeviceInput>
  ): Promise<void> {
    await addPushDevice(this.db, actor, sessionId, body);
  }

  @Delete('push')
  @HttpCode(204)
  async removeDevice(@CurrentActor() actor: Actor, @CurrentSession() sessionId: string): Promise<void> {
    await removePushDevice(this.db, actor, sessionId);
  }

  @Patch(':id')
  @HttpCode(204)
  async setRead(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.readInput)) body: z.infer<typeof input.readInput>
  ): Promise<void> {
    await notifications.setRead(this.db, actor, body.read, id);
  }
}

/** Running the server. Every function called here checks for an admin itself, and none of them returns money data. */
@Controller('api/admin')
export class AdminController {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(JOBS) private readonly jobs: Jobs,
    @Inject(LOAD_MAIL) private readonly loadMail: email.LoadMail,
    @Inject(CONNECT_MAIL) private readonly connectMail: email.ConnectMail,
    @Inject(CONFIG) private readonly config: Config,
    @Inject(ASK_MODEL) private readonly askModel: reader.AskModel,
    @Inject(LOAD_RELEASES) private readonly loadReleases: LoadReleases
  ) {}

  @Get('updates')
  updates(@CurrentActor() actor: Actor): Promise<UpdateInfo> {
    return updateInfo(this.db, actor);
  }

  /** Asks now, instead of waiting for the daily look. */
  @Post('updates/check')
  @HttpCode(200)
  checkUpdates(@CurrentActor() actor: Actor): Promise<UpdateInfo> {
    return checkNow(this.db, actor, this.loadReleases);
  }

  @Get('reader')
  async reader(
    @CurrentActor() actor: Actor
  ): Promise<{ settings: Awaited<ReturnType<typeof reader.getReaderSettings>> }> {
    return { settings: await reader.getReaderSettings(this.db, actor) };
  }

  @Put('reader')
  @HttpCode(204)
  async setReader(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.readerInput)) body: z.infer<typeof input.readerInput>
  ): Promise<void> {
    await reader.setReader(this.db, new FieldCipher(this.config.APP_SECRET), this.askModel, actor, body);
  }

  @Delete('reader')
  @HttpCode(204)
  async removeReader(@CurrentActor() actor: Actor): Promise<void> {
    await reader.removeReader(this.db, actor);
  }

  @Get('email')
  email(@CurrentActor() actor: Actor): Promise<EmailSetup> {
    return email.getEmailSetup(this.db, actor, this.config);
  }

  @Put('email')
  @HttpCode(204)
  async setEmail(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.emailInput)) body: z.infer<typeof input.emailInput>
  ): Promise<void> {
    const cipher = new FieldCipher(this.config.APP_SECRET);
    await email.setEmailSettings(this.db, cipher, this.connectMail, this.config, actor, body);
  }

  @Delete('email')
  @HttpCode(204)
  async removeEmail(@CurrentActor() actor: Actor): Promise<void> {
    await email.removeEmailSettings(this.db, this.config, actor);
  }

  @Get('email/templates')
  templates(@CurrentActor() actor: Actor): Promise<EmailTemplate[]> {
    return templates.listTemplates(this.db, actor);
  }

  @Put('email/templates/:key')
  @HttpCode(204)
  async setTemplate(
    @CurrentActor() actor: Actor,
    @Param('key', new input.Check(input.templateKey)) key: z.infer<typeof input.templateKey>,
    @Body(new input.Check(input.templateInput)) body: z.infer<typeof input.templateInput>
  ): Promise<void> {
    await templates.setTemplate(this.db, actor, key, body);
  }

  @Delete('email/templates/:key')
  @HttpCode(204)
  async resetTemplate(
    @CurrentActor() actor: Actor,
    @Param('key', new input.Check(input.templateKey)) key: z.infer<typeof input.templateKey>
  ): Promise<void> {
    await templates.setTemplate(this.db, actor, key, null);
  }

  @Get('people')
  people(@CurrentActor() actor: Actor): Promise<Person[]> {
    return people.listPeople(this.db, actor);
  }

  @Post('people')
  createLogin(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.loginInput)) body: z.infer<typeof input.loginInput>
  ): Promise<{ password: string }> {
    return createLogin(this.db, actor, body, hashPassword);
  }

  @Put('people/:userId/role')
  @HttpCode(204)
  async setRole(
    @CurrentActor() actor: Actor,
    @UserId() userId: string,
    @Body(new input.Check(input.serverRoleInput)) body: z.infer<typeof input.serverRoleInput>
  ): Promise<void> {
    await people.setServerRole(this.db, actor, userId, body.role);
  }

  @Put('people/:userId/blocked')
  @HttpCode(204)
  async setBlocked(
    @CurrentActor() actor: Actor,
    @UserId() userId: string,
    @Body(new input.Check(input.blockedInput)) body: z.infer<typeof input.blockedInput>
  ): Promise<void> {
    await people.setBlocked(this.db, actor, userId, body.blocked);
  }

  @Get('links')
  links(@CurrentActor() actor: Actor): Promise<OpenLink[]> {
    return people.listOpenLinks(this.db, actor);
  }

  @Delete('links/:id')
  @HttpCode(204)
  async cancelLink(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await people.cancelLink(this.db, actor, id);
  }

  @Get('features')
  features(@CurrentActor() actor: Actor): Promise<Feature[]> {
    return features.listFeatures(this.db, actor);
  }

  @Put('features/:key')
  @HttpCode(204)
  async setFeature(
    @CurrentActor() actor: Actor,
    @Param('key', new input.Check(input.featureKey)) key: z.infer<typeof input.featureKey>,
    @Body(new input.Check(input.switchInput)) body: z.infer<typeof input.switchInput>
  ): Promise<void> {
    await features.setFeature(this.db, actor, key, body.enabled);
  }

  @Get('server')
  async server(@CurrentActor() actor: Actor): Promise<ServerInfo> {
    await requireAdmin(this.db, actor);
    const { rows } = await this.db.execute<{ version: string }>(
      sql`SELECT current_setting('server_version') AS version`
    );
    return {
      version,
      databaseVersion: rows[0]!.version.split(' ')[0]!,
      emailReady: (await this.loadMail()) !== null,
      jobs: await this.jobs.status(),
    };
  }

  /** Only ever goes to the admin who asks, so it cannot be used to send mail to others. */
  @Post('test-email')
  @HttpCode(204)
  async testEmail(@CurrentActor() actor: Actor): Promise<void> {
    await requireAdmin(this.db, actor);
    const mail = await this.loadMail();
    if (!mail) throw new CoreError('invalid', 'Email is not set up. An admin can do that under Email and status.');
    await email.sendTest(this.db, actor, mail.send);
  }
}
