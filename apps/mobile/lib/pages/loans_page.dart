import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/add_worth_page.dart';
import 'package:richebutler/pages/loan_page.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/line_chart.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/space_pills.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Asset, LoanItem, LoanStep, SpaceRole;

/// Every loan in one list, with what it still costs and when it ends.
class LoansPage extends ConsumerStatefulWidget {
  const LoansPage({super.key});

  @override
  ConsumerState<LoansPage> createState() => _LoansPageState();
}

class _LoansPageState extends ConsumerState<LoansPage> {
  String? _spaceId;

  Widget _open(Texts texts, LoanItem loan) {
    final look = assetLook(texts, loan.kind);
    return WealthRow(
      icon: look.icon,
      tint: look.tint,
      name: loan.name,
      about: [
        ?loan.provider,
        if (loan.rate case final rate?) rateText(rate),
        if (loan.endsOn case final day?) texts.endsIn(monthText(texts, day)),
      ],
      value: loan.owed,
      note: loan.emi == null
          ? null
          : AmountText((show) => texts.aMonth(show(loan.emi!)), style: context.styles.bodySmall),
      onTap: () => openPage(context, LoanPage(loan.accountId, name: loan.name)),
    );
  }

  Widget _closed(Texts texts, Asset item) {
    final look = assetLook(texts, item.kind);
    return WealthRow(
      icon: look.icon,
      tint: look.tint,
      name: item.name,
      about: [?item.provider, texts.closedOnText(dayText(texts, item.closedOn!))],
      value: 0,
      onTap: () => openPage(context, LoanPage(item.accountId, name: item.name)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final spaces = ref.watch(signedInProvider).me.spaces;
    final canAdd = spaces.any((space) => space.role != SpaceRole.viewer);
    final answer = ref.watch(loansProvider(_spaceId));
    final assets = ref.watch(assetsProvider);
    final error = answer.error ?? assets.error;
    final isReady = answer.hasValue && assets.hasValue;
    final loans = answer.value?.loans ?? const <LoanItem>[];
    final closed = [
      for (final item in assets.value ?? const <Asset>[])
        if (item.kind.isLoan && item.closedOn != null && (_spaceId == null || item.spaceId == _spaceId)) item,
    ];
    void add() => openForm<void>(context, const AddWorthPage(isLoan: true));
    return SectionPage(
      title: texts.worthLoans,
      error: isReady ? error : null,
      action: canAdd ? IconButton(tooltip: texts.addLoan, icon: const Icon(LucideIcons.plus), onPressed: add) : null,
      onRefresh: () {
        ref
          ..invalidate(assetsProvider)
          ..invalidate(loanStepsProvider);
        return ref.refresh(loansProvider(_spaceId).future);
      },
      children: [
        if (spaces.length > 1) SpacePills(chosen: _spaceId, onChosen: (id) => setState(() => _spaceId = id)),
        if (!isReady && error != null)
          Problem(
            text: failureText(texts, error),
            onRetry: () => ref
              ..invalidate(assetsProvider)
              ..invalidate(loansProvider(_spaceId)),
          )
        else if (!isReady) ...const [Skeleton(height: 180), Skeleton(height: 160)] else if (loans.isEmpty &&
            closed.isEmpty)
          Panel(
            child: Message(
              icon: LucideIcons.handCoins,
              title: texts.loansEmpty,
              text: texts.loansEmptyText,
              action: canAdd ? FilledButton(onPressed: add, child: Text(texts.addLoan)) : null,
            ),
          )
        else ...[
          if (loans.isNotEmpty) ...[
            _Overall(loans),
            Section(title: texts.worthLoans, children: [for (final loan in loans) _open(texts, loan)]),
            if (loans.length > 1)
              ShareSection(
                title: texts.owedByLoan,
                parts: [for (final (index, loan) in loans.indexed) (label: loan.name, value: loan.owed, tint: index)],
              )
            else if (loans.single.plan case final plan?)
              ShareSection(
                title: texts.willPay,
                parts: [
                  (label: texts.kindLoan, value: loans.single.owed, tint: 0),
                  (label: texts.interest, value: whole(plan.interest), tint: 4),
                ],
              ),
            _GoingDown([
              for (final loan in loans)
                if (loan.plan != null) loan,
            ]),
          ],
          if (closed.isNotEmpty)
            Section(title: texts.paidOff, children: [for (final item in closed) _closed(texts, item)]),
        ],
      ],
    );
  }
}

class _Overall extends StatelessWidget {
  const _Overall(this.loans);

  final List<LoanItem> loans;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    int sum(int Function(LoanItem loan) pick) => loans.fold(0, (total, loan) => total + pick(loan));
    final muted = context.styles.bodyMedium!.copyWith(color: context.colors.muted);
    final interest = sum((loan) => loan.plan?.interest ?? 0);
    final ends = [for (final loan in loans) ?loan.endsOn]..sort();
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(texts.youStillOwe, style: muted),
          const SizedBox(height: 4),
          HeroAmount(sum((loan) => loan.owed)),
          if (ends.isNotEmpty) AmountText((show) => texts.interestOnTop(show(whole(interest))), style: muted),
          const SizedBox(height: 8),
          Facts([
            (texts.emisMonth, Facts.amount(context, sum((loan) => loan.emi ?? 0))),
            if (ends.isNotEmpty) (texts.debtFree, Facts.words(context, monthText(texts, ends.last))),
          ]),
        ],
      ),
    );
  }
}

/// What is still owed after each month, over all of these loans together. Nothing until every plan is there.
class _GoingDown extends ConsumerWidget {
  const _GoingDown(this.loans);

  final List<LoanItem> loans;

  static const _most = 60;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final plans = [for (final loan in loans) ref.watch(loanStepsProvider(loan.accountId)).value];
    if (plans.isEmpty || plans.contains(null)) return const SizedBox.shrink();
    final steps = plans.cast<List<LoanStep>>();
    final longest = steps.reduce((a, b) => a.length >= b.length ? a : b);
    if (longest.isEmpty) return const SizedBox.shrink();
    final every = max(1, (longest.length / _most).ceil());
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Heading(texts.goesDown, style: context.styles.titleMedium),
          const SizedBox(height: 4),
          LineChart(
            title: texts.owedMonthly,
            points: [
              (label: texts.today, value: loans.fold(0, (sum, loan) => sum + loan.owed)),
              for (var month = every; month < longest.length + every; month += every)
                if (min(month, longest.length) - 1 case final at)
                  (
                    label: monthText(texts, longest[at].date),
                    value: steps.fold(0, (sum, list) => sum + (at < list.length ? list[at].left : 0)),
                  ),
            ],
            caption: Text(texts.emisOfToday, style: context.styles.bodySmall),
          ),
        ],
      ),
    );
  }
}
