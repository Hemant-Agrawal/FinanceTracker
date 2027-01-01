import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/account_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/insights_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/account_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show BankCheck, BankFinding, BankFindingKind, SavingsCheck, SpaceKind;

AccountLook _lookOf(Texts texts, BankFindingKind kind) => switch (kind) {
  BankFindingKind.charge => (label: texts.findCharge, icon: LucideIcons.receipt, tint: 4),
  BankFindingKind.double_ => (label: texts.findDouble, icon: LucideIcons.copy, tint: 2),
  BankFindingKind.dearer => (label: texts.findDearer, icon: LucideIcons.trendingUp, tint: 2),
  BankFindingKind.interest => (label: texts.findInterest, icon: LucideIcons.percent, tint: 1),
  BankFindingKind.loan => (label: texts.findLoan, icon: LucideIcons.landmark, tint: 4),
  BankFindingKind.maturity => (label: texts.findMaturity, icon: LucideIcons.landmark, tint: 0),
  BankFindingKind.reward => (label: texts.findReward, icon: LucideIcons.badgePercent, tint: 3),
  // Of a newer server.
  _ => (label: texts.findings, icon: LucideIcons.circleAlert, tint: 3),
};

/// The year is only said when it is another one.
String _dayOf(Texts texts, String value) {
  final day = Day(value);
  return value.substring(0, 4) == Day.today().value.substring(0, 4)
      ? day.short(texts.localeName)
      : day.full(texts.localeName);
}

/// Fees, double payments and missing interest: what is worth a call to the bank.
class BankCheckPage extends ConsumerStatefulWidget {
  const BankCheckPage({super.key});

  @override
  ConsumerState<BankCheckPage> createState() => _BankCheckPageState();
}

class _BankCheckPageState extends ConsumerState<BankCheckPage> {
  bool _showsDone = false;

  Widget _findings(Texts texts, BankCheck data) {
    final open = data.findings.where((item) => !item.done).toList();
    final done = data.findings.where((item) => item.done).toList();
    return Section(
      title: open.isEmpty ? texts.findings : texts.worthAsking,
      children: [
        for (final item in open) _Finding(item, key: ValueKey(item.key)),
        if (open.isEmpty)
          Message(
            icon: LucideIcons.circleCheck,
            title: texts.nothingOdd,
            text: data.looked == 0 ? texts.nothingOddImport : texts.nothingOddText('${data.looked}'),
          ),
        if (done.isNotEmpty)
          Semantics(
            expanded: _showsDone,
            child: TextButton(
              onPressed: () => setState(() => _showsDone = !_showsDone),
              child: Text(_showsDone ? texts.hideDone : texts.showDone('${done.length}')),
            ),
          ),
        if (_showsDone)
          for (final item in done) _Finding(item, key: ValueKey(item.key)),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final check = ref.watch(bankCheckProvider);
    return SectionPage(
      title: texts.bankCheck,
      subtitle: texts.bankCheckText,
      error: check.hasValue ? check.error : null,
      onRefresh: () => ref.refresh(bankCheckProvider.future),
      children: switch (check) {
        AsyncValue(:final value?) => [
          _findings(texts, value),
          if (value.savings.isNotEmpty)
            Section(
              title: texts.savingsPay,
              children: [for (final item in value.savings) _Savings(item, key: ValueKey(item.accountId))],
            ),
        ],
        AsyncError(:final error) => [
          Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(bankCheckProvider)),
        ],
        _ => const [Skeleton(height: 240)],
      },
    );
  }
}

String _describe(Texts texts, BankFinding item, String Function(int value) show) {
  final (expected, actual) = (show(item.expected ?? 0), show(item.actual ?? 0));
  final date = _dayOf(texts, item.date);
  return switch (item.kind) {
    BankFindingKind.charge => texts.chargeText(item.account, date),
    BankFindingKind.double_ => texts.doubleText(item.account, date),
    BankFindingKind.dearer => texts.dearerText(expected, actual, date),
    BankFindingKind.interest => texts.interestText(actual, date, expected),
    BankFindingKind.loan => texts.loanText(actual, date, expected),
    BankFindingKind.maturity => texts.maturityText(actual, expected),
    BankFindingKind.reward => texts.rewardText(actual, expected, date),
    _ => texts.chargeText(item.account, date),
  };
}

class _Finding extends ConsumerStatefulWidget {
  const _Finding(this.item, {super.key});

  final BankFinding item;

  @override
  ConsumerState<_Finding> createState() => _FindingState();
}

class _FindingState extends ConsumerState<_Finding> with Sending {
  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final item = widget.item;
    final look = _lookOf(texts, item.kind);
    final color = item.done ? context.colors.muted : null;
    // Shared and private things stand in one list here. Private is not marked.
    final family = ref
        .watch(signedInProvider)
        .me
        .spaces
        .where((space) => space.id == item.spaceId && space.kind != SpaceKind.private)
        .firstOrNull;
    return Padding(
      padding: const EdgeInsets.fromLTRB(Sizes.side, 10, Sizes.side, 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          IconTile(icon: look.icon, tint: look.tint),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                WithEnd(
                  end: Column(
                    crossAxisAlignment: context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end,
                    children: [
                      Amount(item.amount, style: context.styles.titleSmall!.copyWith(color: color)),
                      if (item.kind == BankFindingKind.dearer) Text(texts.moreAMonth, style: context.styles.bodySmall),
                    ],
                  ),
                  child: Text(item.name, style: context.styles.titleSmall!.copyWith(color: color)),
                ),
                AmountText((show) => '${look.label}. ${_describe(texts, item, show)}', style: context.styles.bodySmall),
                if (family != null)
                  Row(
                    spacing: 4,
                    children: [
                      Icon(LucideIcons.users, size: 13, color: context.colors.muted),
                      Flexible(child: Text(family.name, style: context.styles.bodySmall)),
                    ],
                  ),
                FailureLine(failure),
                if (item.canEdit)
                  Align(
                    alignment: Alignment.centerLeft,
                    child: TextButton.icon(
                      style: TextButton.styleFrom(padding: EdgeInsets.zero),
                      onPressed: isBusy
                          ? null
                          : () => send(
                              () => ref
                                  .read(changesProvider)
                                  .insights((service) => service.setDone(item, isDone: !item.done)),
                            ),
                      icon: Icon(item.done ? LucideIcons.undo2 : LucideIcons.check, size: 16),
                      label: Text(
                        item.done ? texts.notDone : texts.done,
                        semanticsLabel: item.done ? texts.notDoneNamed(item.name) : texts.markDone(item.name),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// 3.5% for 350 hundredths of a percent.
String _percent(int rate) => '${_typedRate(rate)}%';

String _typedRate(int rate) => (rate / 100).toStringAsFixed(2).replaceFirst(RegExp(r'\.?0+$'), '');

class _Savings extends StatelessWidget {
  const _Savings(this.item, {super.key});

  final SavingsCheck item;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return InkWell(
      onTap: () => openPage(context, AccountPage(accountId: item.accountId, name: item.account)),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(Sizes.side, 10, 8, 10),
        child: WithEnd(
          end: item.canEdit
              ? OutlinedButton(
                  onPressed: () => openForm<void>(context, _RateForm(item)),
                  child: Text(item.rate == null ? texts.enterRate : texts.rateIs(_percent(item.rate!))),
                )
              : const SizedBox.shrink(),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(item.account, style: context.styles.titleSmall),
              AmountText(
                (show) => switch (item.paid) {
                  null => texts.savingsUnknown,
                  final paid => texts.savingsPaid(
                    _percent(paid.rate),
                    show(paid.interest),
                    _dayOf(texts, paid.from),
                    _dayOf(texts, paid.to),
                  ),
                },
                style: context.styles.bodySmall,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// What the bank says it pays, to compare with what came.
class _RateForm extends ConsumerStatefulWidget {
  const _RateForm(this.item);

  final SavingsCheck item;

  @override
  ConsumerState<_RateForm> createState() => _RateFormState();
}

class _RateFormState extends ConsumerState<_RateForm> with Sending {
  late String _rate = switch (widget.item.rate) {
    null => '',
    final rate => _typedRate(rate),
  };

  Future<void> _save(Texts texts) => sendAndClose(() async {
    final text = _rate.replaceAll(RegExp(r'[%\s]'), '').replaceFirst(',', '.');
    final rate = text.isEmpty ? null : ((double.tryParse(text) ?? 0) * 100).round();
    if (rate != null && (rate < 1 || rate > 2000)) throw FormProblem(texts.savingsRateProblem);
    await ref.read(changesProvider).insights((service) => service.setRate(widget.item.accountId, rate));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.interestOf(widget.item.account),
      action: texts.save,
      failure: failure,
      isBusy: isBusy,
      onSave: () => _save(texts),
      children: [
        NumberField(
          label: texts.interestPercent,
          text: _rate,
          example: '3',
          hint: Text(texts.savingsRateHint, style: context.styles.bodySmall),
          onChanged: (text) {
            _rate = text;
            clearFailure();
          },
        ),
      ],
    );
  }
}
