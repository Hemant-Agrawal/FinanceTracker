import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type {
  Account,
  BackupKey,
  BackupStatus,
  Category,
  ConnectionRequest,
  Contact,
  CreatedLink,
  Currency,
  HomeKey,
  HomeProof,
  Invitation,
  LinkInfo,
  Me,
  Member,
  Page,
  PersonPicture,
  ServerStatus,
  Space,
  SpendingReport,
  TodaySummary,
  Transaction,
} from '@richebutler/contract';
import { eq } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { hashPassword } from 'better-auth/crypto';
import type { z } from 'zod';
import type { BackupService } from '@/backup/service';
import type { Config } from '@/config';
import * as access from '@/core/access';
import { requestReset, sendInvite, sendResetLink } from '@/core/access-emails';
import * as categories from '@/core/categories';
import * as connections from '@/core/connections';
import type { LoadMail } from '@/core/email-settings';
import * as currency from '@/core/currency';
import type { Actor } from '@/core/actor';
import { updateEntry } from '@/core/edit';
import { exportEverything, exportTransactions } from '@/core/export';
import { CoreError } from '@/core/errors';
import { readFeatures } from '@/core/features';
import { homeKey, homeProof, isFromHome } from '@/core/home-network';
import * as invitations from '@/core/invitations';
import { addForFamily, addTransaction, shareWithFamily, takeBackFromFamily } from '@/core/moves';
import { withRewards } from '@/core/rewards';
import * as ledger from '@/core/ledger';
import { spendingReport } from '@/core/report';
import * as profile from '@/core/profile';
import * as spaces from '@/core/spaces';
import { getToday } from '@/core/today';
import type { Database } from '@/db/client';
import { authUser } from '@/db/schema';
import { addressOf, passedAddresses } from '@/http/address';
import { BeforeOwnPassword, CurrentActor, OpenedAt, Public } from '@/http/guards';
import * as input from '@/http/input';
import { Limiter, visitorOf } from '@/http/limits';
import { sendFile } from '@/http/tags-controller';
import { setReminderSettings } from '@/reminders';
import { BACKUPS, CONFIG, DATABASE, LOAD_MAIL } from '@/http/tokens';
import { version } from '../../package.json';

const Id = (name: string) => Param(name, new input.Check(input.uuid));

/** Getting in: first setup, invites and password resets. Logging in itself is under /api/auth. */
@Controller('api')
export class AccessController {
  /** Counted for each address people come from, never for each email, which would tell who has a login. */
  private readonly forgotLimiter = new Limiter(5);

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) private readonly config: Config,
    @Inject(LOAD_MAIL) private readonly loadMail: LoadMail
  ) {}

  @Public()
  @Get('status')
  async status(): Promise<ServerStatus> {
    return { needsSetup: await access.needsSetup(this.db), emailReady: (await this.loadMail()) !== null };
  }

  @Public()
  @Get('home-proof')
  homeProof(
    @Req() { socket, headers }: Request,
    @Query(new input.Check(input.homeProofQuery)) { user, nonce }: z.infer<typeof input.homeProofQuery>
  ): HomeProof {
    if (!isFromHome(passedAddresses(socket.remoteAddress, headers))) {
      throw new CoreError('forbidden', 'This only works inside your home network.');
    }
    const origin = new URL(addressOf(this.config, headers.host)).origin;
    return { origin, proof: homeProof(this.config.APP_SECRET, user, nonce, origin) };
  }

  @Get('home-key')
  homeKey(@CurrentActor() actor: Actor): HomeKey {
    return { key: homeKey(this.config.APP_SECRET, actor.userId) };
  }

  @Public()
  @Post('setup')
  @HttpCode(204)
  async setup(@Body(new input.Check(input.setupInput)) user: z.infer<typeof input.setupInput>): Promise<void> {
    await access.createFirstAdmin(this.db, user, hashPassword);
  }

  // A POST, so the token stays out of addresses and logs.
  @Public()
  @Post('links/check')
  @HttpCode(200)
  checkLink(@Body(new input.Check(input.tokenInput)) body: z.infer<typeof input.tokenInput>): Promise<LinkInfo> {
    return access.describeLink(this.db, body.token);
  }

  @Public()
  @Post('join')
  @HttpCode(204)
  async join(
    @Body(new input.Check(input.joinInput)) { token, ...user }: z.infer<typeof input.joinInput>
  ): Promise<void> {
    await access.joinWithInvite(this.db, token, user, hashPassword);
  }

  @Public()
  @Post('reset')
  @HttpCode(204)
  async reset(@Body(new input.Check(input.resetInput)) body: z.infer<typeof input.resetInput>): Promise<void> {
    await access.resetPassword(this.db, body.token, body.password, hashPassword);
  }

  /** Answers the same for every email, and before anything is looked up, so nobody can find out who has a login. */
  @Public()
  @Post('forgot')
  @HttpCode(204)
  async forgot(
    @Req() request: Request,
    @Body(new input.Check(input.resetLinkInput)) body: z.infer<typeof input.resetLinkInput>
  ): Promise<void> {
    const mail = await this.loadMail();
    if (!mail) {
      throw new CoreError('invalid', 'Email is not set up. An admin can do that under Email and status.');
    }
    if (!this.forgotLimiter.allows(visitorOf(request.ip))) {
      throw new CoreError('conflict', 'That was a lot at once. Wait a minute.');
    }
    requestReset(this.db, mail, body.email).catch((error: unknown) =>
      console.error('A reset link could not be made:', (error as { code?: string }).code ?? 'unknown reason')
    );
  }

  @Post('links/accept')
  @HttpCode(204)
  async accept(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.tokenInput)) body: z.infer<typeof input.tokenInput>
  ): Promise<void> {
    await access.acceptInvite(this.db, actor, body.token);
  }

  @Post('invites')
  async invite(
    @CurrentActor() actor: Actor,
    @OpenedAt() address: string,
    @Body(new input.Check(input.inviteInput)) body: z.infer<typeof input.inviteInput>
  ): Promise<CreatedLink> {
    const mail = await this.loadMail();
    return sendInvite(this.db, actor, body.email && mail ? mail.appUrl : address, mail?.send ?? null, body);
  }

  @Get('contacts')
  contacts(@CurrentActor() actor: Actor): Promise<Contact[]> {
    return invitations.listContacts(this.db, actor);
  }

  @Post('contacts/invite')
  @HttpCode(204)
  async inviteContact(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.contactInviteInput)) body: z.infer<typeof input.contactInviteInput>
  ): Promise<void> {
    await access.inviteContact(this.db, actor, body);
  }

  @Get('invitations')
  invitations(@CurrentActor() actor: Actor): Promise<Invitation[]> {
    return invitations.listInvitations(this.db, actor);
  }

  @Post('invitations/:id')
  @HttpCode(204)
  async answer(
    @CurrentActor() actor: Actor,
    @Id('id') id: string,
    @Body(new input.Check(input.answerInput)) body: z.infer<typeof input.answerInput>
  ): Promise<void> {
    if (body.accept) await access.acceptInvitation(this.db, actor, id);
    else await invitations.declineInvitation(this.db, actor, id);
  }

  @Post('reset-links')
  async resetLink(
    @CurrentActor() actor: Actor,
    @OpenedAt() address: string,
    @Body(new input.Check(input.resetLinkInput)) body: z.infer<typeof input.resetLinkInput>
  ): Promise<CreatedLink> {
    const mail = await this.loadMail();
    return sendResetLink(this.db, actor, mail?.appUrl ?? address, mail?.send ?? null, body.email);
  }

  @BeforeOwnPassword()
  @Post('me/password')
  @HttpCode(204)
  async ownPassword(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.ownPasswordInput)) body: z.infer<typeof input.ownPasswordInput>
  ): Promise<void> {
    await access.chooseOwnPassword(this.db, actor, body.password, hashPassword);
  }

  @Get('connections')
  requests(@CurrentActor() actor: Actor): Promise<ConnectionRequest[]> {
    return connections.listConnectionRequests(this.db, actor);
  }

  /** Answers the same for every email, so nobody can find out who uses this server. */
  @Post('connections')
  @HttpCode(204)
  async connect(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.connectInput)) body: z.infer<typeof input.connectInput>
  ): Promise<void> {
    await connections.askToConnect(this.db, actor, body.email);
  }

  @Post('connections/:id')
  @HttpCode(204)
  async answerConnection(
    @CurrentActor() actor: Actor,
    @Id('id') id: string,
    @Body(new input.Check(input.answerInput)) body: z.infer<typeof input.answerInput>
  ): Promise<void> {
    await connections.answerConnection(this.db, actor, id, body.accept);
  }

  @Delete('connections/:id')
  @HttpCode(204)
  async takeBackRequest(@CurrentActor() actor: Actor, @Id('id') id: string): Promise<void> {
    await connections.takeBackRequest(this.db, actor, id);
  }

  @Delete('contacts/:userId')
  @HttpCode(204)
  async disconnect(
    @CurrentActor() actor: Actor,
    @Param('userId', new input.Check(input.userId)) userId: string
  ): Promise<void> {
    await connections.disconnect(this.db, actor, userId);
  }

  @BeforeOwnPassword()
  @Get('me')
  async me(@CurrentActor() actor: Actor): Promise<Me> {
    const [user] = await this.db.select().from(authUser).where(eq(authUser.id, actor.userId));
    const { id, name, email, role, mutedNotifications, timezone, reminderHour, reminderEmail, reminderAmounts } = user!;
    return {
      id,
      name,
      email,
      role,
      mustChangePassword: user!.mustChangePassword,
      twoFactor: user!.twoFactorEnabled,
      muted: mutedNotifications as Me['muted'],
      reminders: { timezone, hour: reminderHour, email: reminderEmail, showAmounts: reminderAmounts },
      spaces: await spaces.listSpaces(this.db, actor),
      features: await readFeatures(this.db),
      version,
      country: user!.country,
      currency: user!.currency,
    };
  }

  @Put('me/profile')
  @HttpCode(204)
  async saveProfile(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.profileInput)) body: z.infer<typeof input.profileInput>
  ): Promise<void> {
    await profile.saveProfile(this.db, actor, body);
  }

  /** The picture itself is the body, see app.ts. */
  @Put('me/picture')
  @HttpCode(204)
  async setPicture(@CurrentActor() actor: Actor, @Body() body: unknown): Promise<void> {
    await profile.setPicture(this.db, actor, Buffer.isBuffer(body) ? body : Buffer.alloc(0));
  }

  @Delete('me/picture')
  @HttpCode(204)
  async removePicture(@CurrentActor() actor: Actor): Promise<void> {
    await profile.removePicture(this.db, actor);
  }

  @Get('pictures')
  pictures(@CurrentActor() actor: Actor): Promise<PersonPicture[]> {
    return profile.listPictures(this.db, actor);
  }

  @Get('pictures/:userId')
  async picture(
    @CurrentActor() actor: Actor,
    @Param('userId', new input.Check(input.userId)) userId: string,
    @Res() response: Response
  ): Promise<void> {
    const found = await profile.readPicture(this.db, actor, userId);
    // Its address has a version, so it can stay on the device of this person.
    response.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
    sendFile(response, found);
  }

  @Put('me/reminders')
  @HttpCode(204)
  async setReminders(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.reminderInput)) body: z.infer<typeof input.reminderInput>
  ): Promise<void> {
    await setReminderSettings(this.db, actor, body);
  }
}

@Controller('api/spaces')
export class SpacesController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Post()
  create(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.newSpaceInput)) body: z.infer<typeof input.newSpaceInput>
  ): Promise<Space> {
    return spaces.createFamilySpace(this.db, actor, body.name, body.members);
  }

  @Get(':id/members')
  members(@CurrentActor() actor: Actor, @Id('id') id: string): Promise<Member[]> {
    return spaces.listMembers(this.db, actor, id);
  }

  @Patch(':id/members/:userId')
  @HttpCode(204)
  async changeRole(
    @CurrentActor() actor: Actor,
    @Id('id') id: string,
    @Param('userId', new input.Check(input.userId)) userId: string,
    @Body(new input.Check(input.roleInput)) body: z.infer<typeof input.roleInput>
  ): Promise<void> {
    await spaces.changeMember(this.db, actor, id, userId, body.role);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  async removeMember(
    @CurrentActor() actor: Actor,
    @Id('id') id: string,
    @Param('userId', new input.Check(input.userId)) userId: string
  ): Promise<void> {
    await spaces.changeMember(this.db, actor, id, userId, null);
  }

  @Get(':id/categories')
  categories(@CurrentActor() actor: Actor, @Id('id') id: string): Promise<{ expense: string[]; income: string[] }> {
    return ledger.listCategories(this.db, actor, id);
  }

  @Get(':id/categories/all')
  allCategories(@CurrentActor() actor: Actor, @Id('id') id: string): Promise<Category[]> {
    return categories.listAllCategories(this.db, actor, id);
  }

  @Post(':id/categories')
  addCategory(
    @CurrentActor() actor: Actor,
    @Id('id') id: string,
    @Body(new input.Check(input.categoryInput)) body: z.infer<typeof input.categoryInput>
  ): Promise<{ id: string }> {
    return categories.addCategory(this.db, actor, id, body);
  }

  @Patch(':id/categories/:categoryId')
  @HttpCode(204)
  async changeCategory(
    @CurrentActor() actor: Actor,
    @Id('id') id: string,
    @Id('categoryId') categoryId: string,
    @Body(new input.Check(input.categoryChange)) body: z.infer<typeof input.categoryChange>
  ): Promise<void> {
    await categories.changeCategory(this.db, actor, id, categoryId, body);
  }

  @Delete(':id/categories/:categoryId')
  @HttpCode(204)
  async removeCategory(
    @CurrentActor() actor: Actor,
    @Id('id') id: string,
    @Id('categoryId') categoryId: string
  ): Promise<void> {
    await categories.removeCategory(this.db, actor, id, categoryId);
  }
}

@Controller('api')
export class LedgerController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get('today')
  today(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.todayQuery)) query: z.infer<typeof input.todayQuery>
  ): Promise<TodaySummary> {
    return getToday(this.db, actor, query.space, query.today);
  }

  @Get('accounts')
  accounts(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.spaceQuery)) query: z.infer<typeof input.spaceQuery>
  ): Promise<Account[]> {
    return ledger.listAccounts(this.db, actor, query.space);
  }

  @Post('accounts')
  async createAccount(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.accountInput)) body: z.infer<typeof input.accountInput>
  ): Promise<{ id: string }> {
    return { id: await ledger.createAccount(this.db, actor, body) };
  }

  @Get('currencies')
  currencies(): Promise<Currency[]> {
    return currency.listCurrencies(this.db);
  }

  @Put('accounts/:id/rate')
  @HttpCode(204)
  async setRate(
    @CurrentActor() actor: Actor,
    @Id('id') id: string,
    @Body(new input.Check(input.rateInput)) body: z.infer<typeof input.rateInput>
  ): Promise<void> {
    await currency.setRate(this.db, actor, id, body);
  }

  @Get('report')
  report(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.reportQuery)) query: z.infer<typeof input.reportQuery>
  ): Promise<SpendingReport> {
    return spendingReport(this.db, actor, query);
  }

  @Get('export/transactions.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment')
  exportTransactions(@CurrentActor() actor: Actor): Promise<string> {
    return exportTransactions(this.db, actor);
  }

  @Get('export/everything.json')
  @Header('Content-Disposition', 'attachment')
  exportEverything(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.exportQuery)) query: z.infer<typeof input.exportQuery>
  ): Promise<object> {
    return exportEverything(this.db, actor, query.today);
  }

  @Get('transactions')
  async transactions(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.transactionQuery)) query: z.infer<typeof input.transactionQuery>
  ): Promise<Page<Transaction>> {
    const found = await ledger.listTransactions(this.db, actor, query);
    return { ...found, rows: await withRewards(this.db, found.rows) };
  }

  @Get('transactions/:id')
  async transaction(@CurrentActor() actor: Actor, @Id('id') id: string): Promise<Transaction> {
    const [found] = await withRewards(this.db, [await ledger.getTransaction(this.db, actor, id)]);
    return found!;
  }

  @Post('transactions')
  async addTransaction(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.newEntryInput)) { familyId, ...body }: z.infer<typeof input.newEntryInput>
  ): Promise<{ id: string }> {
    const id = familyId
      ? await addForFamily(this.db, actor, familyId, body)
      : await addTransaction(this.db, actor, body);
    return { id };
  }

  @Put('transactions/:id/family')
  @HttpCode(204)
  async share(
    @CurrentActor() actor: Actor,
    @Id('id') id: string,
    @Body(new input.Check(input.familyInput)) body: z.infer<typeof input.familyInput>
  ): Promise<void> {
    await shareWithFamily(this.db, actor, id, body.familyId);
  }

  @Delete('transactions/:id/family')
  @HttpCode(204)
  async takeBack(@CurrentActor() actor: Actor, @Id('id') id: string): Promise<void> {
    await takeBackFromFamily(this.db, actor, id);
  }

  @Put('transactions/:id')
  @HttpCode(204)
  async updateTransaction(
    @CurrentActor() actor: Actor,
    @Id('id') id: string,
    @Body(new input.Check(input.entryInput)) body: z.infer<typeof input.entryInput>
  ): Promise<void> {
    await updateEntry(this.db, actor, id, body);
  }

  @Delete('transactions/:id')
  @HttpCode(204)
  async deleteTransaction(@CurrentActor() actor: Actor, @Id('id') id: string): Promise<void> {
    await ledger.setDeleted(this.db, actor, id, true);
  }

  @Post('transactions/:id/restore')
  @HttpCode(204)
  async restoreTransaction(@CurrentActor() actor: Actor, @Id('id') id: string): Promise<void> {
    await ledger.setDeleted(this.db, actor, id, false);
  }
}

@Controller('api/backups')
export class BackupsController {
  constructor(@Inject(BACKUPS) private readonly backups: BackupService) {}

  @Get()
  status(@CurrentActor() actor: Actor): Promise<BackupStatus> {
    return this.backups.status(actor);
  }

  @Post('key')
  createKey(@CurrentActor() actor: Actor): Promise<BackupKey> {
    return this.backups.createKey(actor);
  }

  @Post('enable')
  @HttpCode(204)
  async enable(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.recipientInput)) body: z.infer<typeof input.recipientInput>
  ): Promise<void> {
    await this.backups.enable(actor, body.recipient);
  }

  @Post('run')
  @HttpCode(204)
  async run(@CurrentActor() actor: Actor): Promise<void> {
    await this.backups.runNow(actor);
  }
}
