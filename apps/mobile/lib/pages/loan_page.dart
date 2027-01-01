import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/account_page.dart';
import 'package:richebutler/pages/asset_page.dart';
import 'package:richebutler/pages/bill_form.dart';
import 'package:richebutler/pages/history_page.dart';
import 'package:richebutler/pages/loan_extra.dart';
import 'package:richebutler/pages/prepayment_form.dart';
import 'package:richebutler/pages/upcoming.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/bill_look.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Asset, Bill, BillKind, LoanItem, LoanPayment, LoanPaymentKind, LoanStep;

/// One loan: what is left, the EMIs to come, and what paying extra would save.
class LoanPage extends ConsumerWidget {
  const LoanPage(this.accountId, {required this.name, super.key});

  final String accountId;
  final String name;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final assets = ref.watch(assetsProvider);
    final loans = ref.watch(loansProvider(null));
    final error = assets.error ?? loans.error;
    final isReady = assets.hasValue && loans.hasValue;
    final item = assets.value?.where((item) => item.accountId == accountId).firstOrNull;
    // Not there once it is paid off.
    final loan = loans.value?.loans.where((loan) => loan.accountId == accountId).firstOrNull;
    return SectionPage(
      title: item?.name ?? name,
      action: item == null ? null : HistoryButton(id: accountId, name: item.name),
      error: isReady ? error : null,
      onRefresh: () {
        ref
          ..invalidate(assetsProvider)
          ..invalidate(loanStepsProvider(accountId))
          ..invalidate(loanPaymentsProvider(accountId));
        return ref.refresh(loansProvider(null).future);
      },
      children: [
        if (!isReady)
          error == null
              ? const Skeleton(height: 240)
              : Problem(
                  text: failureText(texts, error),
                  onRetry: () => ref
                    ..invalidate(assetsProvider)
                    ..invalidate(loansProvider(null)),
                )
        else if (item != null) ...[
          _Head(item, loan: loan),
          if (loan?.plan != null) ...[LoanExtra(loan!, spare: loans.value!.spare), _Emis(loan, canAdd: item.canEdit)],
          AssetValues(item),
          BankDetails(accountId: accountId, name: item.name, isRow: true),
          LinkPanel(
            icon: LucideIcons.list,
            label: texts.transactions,
            onTap: () => openPage(context, AccountPage(accountId: accountId, name: item.name, isPlain: true)),
          ),
        ],
      ],
    );
  }
}

class _Head extends ConsumerWidget {
  const _Head(this.item, {required this.loan});

  final Asset item;
  final LoanItem? loan;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final colors = context.colors;
    final loan = this.loan;
    final start = loan?.start.amount ?? 0;
    final paid = loan == null ? 0 : start - loan.owed;
    final payments = ref.watch(loanPaymentsProvider(item.accountId)).value ?? const <LoanPayment>[];
    List<LoanPayment> of(LoanPaymentKind kind) => payments.where((payment) => payment.kind == kind).toList();
    int sum(List<LoanPayment> rows) => rows.fold(0, (total, row) => total + row.amount);
    final (emis, extras) = (of(LoanPaymentKind.emi), of(LoanPaymentKind.prepayment));
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            [assetLook(texts, item.kind).label, ?item.provider, ?item.holder].join(', '),
            style: context.styles.bodyMedium,
          ),
          const SizedBox(height: 8),
          Text(
            item.closedOn == null ? texts.stillOwed : texts.paidOffOn(dayText(texts, item.closedOn!)),
            style: context.styles.bodyMedium!.copyWith(color: colors.muted),
          ),
          HeroAmount(loan?.owed ?? 0),
          if (loan != null && paid > 0) ...[
            const SizedBox(height: 12),
            LinearProgressIndicator(
              value: (paid / start).clamp(0, 1),
              semanticsLabel: texts.paidBack,
              minHeight: 8,
              borderRadius: BorderRadius.circular(4),
              color: colors.gain,
              backgroundColor: colors.hover,
            ),
            const SizedBox(height: 4),
            AmountText(
              (show) => texts.paidBackOf(show(paid), show(start), dayText(texts, loan.start.date)),
              style: context.styles.bodySmall,
            ),
          ],
          const SizedBox(height: 8),
          Facts([
            if (item.rate case final rate?) (texts.interestYear, Facts.words(context, rateText(rate))),
            if (item.monthly case final emi?) ('EMI', Facts.amount(context, emi)),
            if (loan?.plan case final plan?) ...[
              (texts.leftTime, Facts.words(context, describeMonths(texts, plan.months))),
              if (loan!.endsOn case final day?) (texts.ends, Facts.words(context, monthText(texts, day))),
              (texts.interestToCome, Facts.amount(context, whole(plan.interest))),
            ],
            if (emis.isNotEmpty) (texts.emisRecorded('${emis.length}'), Facts.amount(context, sum(emis))),
            if (extras.isNotEmpty) (texts.prepaidSoFar, Facts.amount(context, sum(extras))),
          ]),
          if (loan != null && loan.plan == null) ...[
            const SizedBox(height: 8),
            Text(
              loan.rate == null || loan.emi == null ? texts.rateMissing : texts.emiTooLow,
              style: context.styles.bodyMedium!.copyWith(color: colors.due),
            ),
          ],
          AssetActions(
            item,
            more: loan == null
                ? null
                : OutlinedButton(
                    onPressed: () => openForm<void>(context, PrepaymentForm(loan)),
                    child: Text(texts.recordPrepayment),
                  ),
          ),
        ],
      ),
    );
  }
}

/// The next EMIs, and how much of each is only interest.
class _Emis extends ConsumerStatefulWidget {
  const _Emis(this.loan, {required this.canAdd});

  final LoanItem loan;
  final bool canAdd;

  @override
  ConsumerState<_Emis> createState() => _EmisState();
}

class _EmisState extends ConsumerState<_Emis> {
  static const _few = 6;
  bool _showsAll = false;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final loan = widget.loan;
    final provider = loanStepsProvider(loan.accountId);
    final answer = ref.watch(provider);
    final steps = answer.value;
    if (steps == null) {
      return Section(
        title: texts.emisToCome,
        children: [
          if (answer.hasError)
            Problem(text: failureText(texts, answer.error!), onRetry: () => ref.invalidate(provider))
          else
            const Skeleton(height: 240),
        ],
      );
    }
    if (steps.isEmpty) return const SizedBox.shrink();
    final hasBills = ref.watch(signedInProvider).me.features['bills'] ?? false;
    // An EMI is a bill like any other, so it is only known by its amount.
    final bill = !hasBills
        ? null
        : (ref.watch(billsProvider).value ?? const <Bill>[])
              .where((bill) => bill.kind == BillKind.emi && bill.spaceId == loan.spaceId && bill.amount == loan.emi)
              .firstOrNull;
    final year = steps.take(12);
    int sum(int Function(LoanStep step) pick) => year.fold(0, (total, step) => total + pick(step));
    return Section(
      title: texts.emisToCome,
      action: hasBills && widget.canAdd && bill == null
          ? TextButton(
              onPressed: () => openForm<void>(
                context,
                BillForm(
                  start: (
                    kind: BillKind.emi,
                    spaceId: loan.spaceId,
                    name: texts.emiOf(loan.name),
                    amount: loan.emi,
                    targetId: null,
                  ),
                ),
              ),
              child: Text(texts.remindMe),
            )
          : null,
      children: [
        if (bill?.due != null) BillRow(bill!),
        for (final step in steps.take(_showsAll ? steps.length : _few))
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 8),
            child: WithEnd(
              end: AmountText(
                (show) => '${texts.leftAfter}: ${show(whole(step.left))}',
                style: context.styles.titleSmall,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(monthText(texts, step.date), style: context.styles.titleSmall),
                  AmountText(
                    (show) =>
                        '${texts.interest}: ${show(whole(step.interest))}, '
                        '${texts.kindLoan}: ${show(whole(step.principal))}',
                    style: context.styles.bodySmall,
                  ),
                ],
              ),
            ),
          ),
        Padding(
          padding: const EdgeInsets.fromLTRB(Sizes.side, 12, Sizes.side, 12),
          child: AmountText(
            (show) =>
                texts.next12(show(whole(sum((step) => step.interest))), show(whole(sum((step) => step.principal)))),
            style: context.styles.bodySmall,
          ),
        ),
        if (steps.length > _few)
          TextButton(
            onPressed: () => setState(() => _showsAll = !_showsAll),
            child: Text(_showsAll ? texts.showLess : texts.showAll('${steps.length}')),
          ),
      ],
    );
  }
}
