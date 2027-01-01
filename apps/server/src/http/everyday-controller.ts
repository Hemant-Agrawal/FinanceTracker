import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Query } from '@nestjs/common';
import type {
  BankBalance,
  BankCheck,
  CalendarMonth,
  LoanPayment,
  LoansPage,
  Milestone,
  PrepaymentAnswer,
  PurchaseCheck,
  MessageKey,
  NetWorthPoint,
  NewMessageKey,
  Reconciliation,
  Rule,
  WaitingMessage,
  LoanStep,
} from '@richebutler/contract';
import type { z } from 'zod';
import type { Actor } from '@/core/actor';
import * as checks from '@/core/bank-check';
import { listBankBalances } from '@/core/bank-balances';
import { checkPurchase, getCalendar } from '@/core/forecast';
import { checkPrepayment, listLoanPayments, listLoans, loanSteps, setLoanPayment } from '@/core/loans';
import { listMilestones } from '@/core/milestones';
import * as messages from '@/core/messages';
import { netWorthHistory } from '@/core/net-worth-history';
import * as reconcile from '@/core/reconcile';
import * as refunds from '@/core/refunds';
import * as review from '@/core/review';
import * as rules from '@/core/rules';
import type { Database } from '@/db/client';
import { CurrentActor, OpenedAt } from '@/http/guards';
import * as input from '@/http/input';
import { DATABASE } from '@/http/tokens';

const Id = () => Param('id', new input.Check(input.uuid));

/** The calendar, loans, the bank check, rules, the review list, refunds, checked balances and bank messages. */
@Controller('api')
export class EverydayController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get('calendar')
  calendar(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.calendarQuery)) query: z.infer<typeof input.calendarQuery>
  ): Promise<CalendarMonth> {
    return getCalendar(this.db, actor, query);
  }

  @Get('calendar/milestones')
  milestones(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.milestonesQuery)) query: z.infer<typeof input.milestonesQuery>
  ): Promise<Milestone[]> {
    return listMilestones(this.db, actor, query);
  }

  /** A POST that changes nothing, so that amounts stay out of addresses and logs. */
  @Post('calendar/purchase')
  @HttpCode(200)
  purchase(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.purchaseInput)) body: z.infer<typeof input.purchaseInput>
  ): Promise<PurchaseCheck> {
    return checkPurchase(this.db, actor, body);
  }

  @Get('loans')
  loans(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.todayQuery)) query: z.infer<typeof input.todayQuery>
  ): Promise<LoansPage> {
    return listLoans(this.db, actor, query.space, query.today);
  }

  @Get('loans/:id/steps')
  steps(
    @CurrentActor() actor: Actor,
    @Param('id', new input.Check(input.uuid)) id: string,
    @Query(new input.Check(input.todayOnlyQuery)) query: z.infer<typeof input.todayOnlyQuery>
  ): Promise<LoanStep[]> {
    return loanSteps(this.db, actor, id, query.today);
  }

  @Get('loans/:id/payments')
  payments(@CurrentActor() actor: Actor, @Id() id: string): Promise<LoanPayment[]> {
    return listLoanPayments(this.db, actor, id);
  }

  @Put('transactions/:id/loan-payment')
  @HttpCode(204)
  async loanPayment(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.loanPaymentInput)) body: z.infer<typeof input.loanPaymentInput>
  ): Promise<void> {
    await setLoanPayment(this.db, actor, id, body);
  }

  @Post('loans/:id/prepayment')
  @HttpCode(200)
  prepayment(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.prepaymentInput)) { today, ...body }: z.infer<typeof input.prepaymentInput>
  ): Promise<PrepaymentAnswer> {
    return checkPrepayment(this.db, actor, id, today, body);
  }

  @Get('checks')
  checks(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.todayQuery)) query: z.infer<typeof input.todayQuery>
  ): Promise<BankCheck> {
    return checks.checkBanks(this.db, actor, query.space, query.today);
  }

  @Put('checks/done')
  @HttpCode(204)
  async checkDone(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.findingInput)) body: z.infer<typeof input.findingInput>
  ): Promise<void> {
    await checks.setFindingDone(this.db, actor, body);
  }

  @Put('checks/rates/:id')
  @HttpCode(204)
  async savingsRate(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.savingsRateInput)) body: z.infer<typeof input.savingsRateInput>
  ): Promise<void> {
    await checks.setSavingsRate(this.db, actor, id, body.rate);
  }

  @Get('net-worth/history')
  history(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.historyQuery)) query: z.infer<typeof input.historyQuery>
  ): Promise<NetWorthPoint[]> {
    return netWorthHistory(this.db, actor, query);
  }

  @Get('rules')
  rules(
    @CurrentActor() actor: Actor,
    @Query(new input.Check(input.spaceQuery)) query: z.infer<typeof input.spaceQuery>
  ): Promise<Rule[]> {
    return rules.listRules(this.db, actor, query.space);
  }

  @Post('rules')
  addRule(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.ruleInput)) body: z.infer<typeof input.ruleInput>
  ): Promise<{ id: string }> {
    return rules.addRule(this.db, actor, body);
  }

  @Delete('rules/:id')
  @HttpCode(204)
  async removeRule(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await rules.removeRule(this.db, actor, id);
  }

  @Post('rules/:id/apply')
  @HttpCode(200)
  applyRule(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.trialInput)) body: z.infer<typeof input.trialInput>
  ): Promise<{ count: number }> {
    return rules.applyRule(this.db, actor, id, body.trial);
  }

  @Get('review/count')
  async reviewCount(@CurrentActor() actor: Actor): Promise<{ count: number }> {
    return { count: await review.countReview(this.db, actor) };
  }

  @Post('review/all')
  @HttpCode(200)
  confirmAll(
    @CurrentActor() actor: Actor,
    @Body(new input.Check(input.spaceQuery)) body: z.infer<typeof input.spaceQuery>
  ): Promise<{ count: number }> {
    return review.confirmAll(this.db, actor, body.space);
  }

  @Post('review/:id')
  @HttpCode(204)
  async confirm(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.reviewInput)) body: z.infer<typeof input.reviewInput>
  ): Promise<void> {
    await review.confirmReview(this.db, actor, id, body);
  }

  @Post('transactions/:id/refunds')
  refund(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.refundInput)) body: z.infer<typeof input.refundInput>
  ): Promise<{ id: string }> {
    return refunds.addRefund(this.db, actor, id, body);
  }

  @Put('transactions/:id/refund-of')
  @HttpCode(204)
  async linkRefund(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.refundLinkInput)) body: z.infer<typeof input.refundLinkInput>
  ): Promise<void> {
    await refunds.linkRefund(this.db, actor, id, body.expenseId);
  }

  @Delete('transactions/:id/refund-of')
  @HttpCode(204)
  async unlinkRefund(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await refunds.unlinkRefund(this.db, actor, id);
  }

  @Get('bank-balances')
  bankBalances(@CurrentActor() actor: Actor): Promise<BankBalance[]> {
    return listBankBalances(this.db, actor);
  }

  @Get('accounts/:id/balance')
  balance(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Query(new input.Check(input.dayQuery)) query: z.infer<typeof input.dayQuery>
  ): Promise<Reconciliation> {
    return reconcile.balanceAt(this.db, actor, id, query.date);
  }

  @Put('accounts/:id/lock')
  @HttpCode(204)
  async lock(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.lockInput)) body: z.infer<typeof input.lockInput>
  ): Promise<void> {
    await reconcile.lockAccount(this.db, actor, id, body);
  }

  @Delete('accounts/:id/lock')
  @HttpCode(204)
  async unlock(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await reconcile.unlockAccount(this.db, actor, id);
  }

  @Put('accounts/:id/cash')
  @HttpCode(204)
  async cash(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.cashInput)) body: z.infer<typeof input.cashInput>
  ): Promise<void> {
    await reconcile.setCash(this.db, actor, id, body.balance);
  }

  @Put('accounts/:id/endings')
  @HttpCode(204)
  async endings(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.endingsInput)) body: z.infer<typeof input.endingsInput>
  ): Promise<void> {
    await messages.setEndings(this.db, actor, id, body.endings);
  }

  @Get('messages')
  waiting(@CurrentActor() actor: Actor): Promise<WaitingMessage[]> {
    return messages.listWaiting(this.db, actor);
  }

  @Post('messages/:id/account')
  @HttpCode(200)
  place(
    @CurrentActor() actor: Actor,
    @Id() id: string,
    @Body(new input.Check(input.placeInput)) body: z.infer<typeof input.placeInput>
  ): Promise<{ count: number }> {
    return messages.placeMessage(this.db, actor, id, body.accountId);
  }

  @Delete('messages/:id')
  @HttpCode(204)
  async ignore(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await messages.ignoreMessage(this.db, actor, id);
  }

  @Get('message-keys')
  keys(@CurrentActor() actor: Actor): Promise<MessageKey[]> {
    return messages.listMessageKeys(this.db, actor);
  }

  @Post('message-keys')
  addKey(
    @CurrentActor() actor: Actor,
    @OpenedAt() address: string,
    @Body(new input.Check(input.messageKeyInput)) body: z.infer<typeof input.messageKeyInput>
  ): Promise<NewMessageKey> {
    return messages.addMessageKey(this.db, actor, address, body.name);
  }

  @Delete('message-keys/:id')
  @HttpCode(204)
  async removeKey(@CurrentActor() actor: Actor, @Id() id: string): Promise<void> {
    await messages.removeMessageKey(this.db, actor, id);
  }
}
