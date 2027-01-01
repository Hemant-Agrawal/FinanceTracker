import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/card_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, CardGoal, CardGoalInput, CardGoalKind, CardGoalPeriod, CardTerms, CardTermsInput;

/// What is typed for one goal. Kept as text until it is saved.
class _Goal {
  _Goal(this.kind) : period = kind == CardGoalKind.lounge ? CardGoalPeriod.quarter : CardGoalPeriod.year;

  _Goal.of(CardGoal goal)
    : kind = goal.kind,
      period = goal.period,
      spend = typedMoney(goal.spend),
      worth = goal.worth == null ? '' : typedMoney(goal.worth!) {
    label.text = goal.label;
  }

  final CardGoalKind kind;
  CardGoalPeriod period;
  String spend = '';
  String worth = '';
  final label = TextEditingController();

  CardGoalInput read(Texts texts) {
    final typed = label.text.trim();
    final name = typed.isEmpty ? cardGoalLook(texts, kind).label : typed;
    final amount = parseMoney(spend) ?? 0;
    if (amount == 0) throw FormProblem(texts.spendBad(name));
    final hasWorth = kind != CardGoalKind.fee && worth.trim().isNotEmpty;
    final value = hasWorth ? parseMoney(worth) : null;
    if (hasWorth && value == null) throw FormProblem(texts.worthBad(name));
    return CardGoalInput(kind: kind, label: typed, spend: amount, period: period, worth: value);
  }
}

/// When the bill is made, what the card costs in a year, and what the bank gives for spending enough.
class CardTermsForm extends ConsumerStatefulWidget {
  const CardTermsForm(this.account, this.terms, {super.key});

  final Account account;
  final CardTerms terms;

  @override
  ConsumerState<CardTermsForm> createState() => _CardTermsFormState();
}

class _CardTermsFormState extends ConsumerState<CardTermsForm> with Sending {
  late int? _statementDay = widget.terms.statementDay;
  late String _fee = widget.terms.annualFee == 0 ? '' : typedMoney(widget.terms.annualFee);
  late Day? _feeDate = widget.terms.feeDate == null ? null : Day(widget.terms.feeDate!);
  late bool _skips = widget.terms.skipsUnrewarded;
  late final _goals = widget.terms.goals.map(_Goal.of).toList();

  /// Cleaned up at the end, while their fields may still be fading out.
  final _removed = <_Goal>[];

  @override
  void dispose() {
    for (final goal in [..._goals, ..._removed]) {
      goal.label.dispose();
    }
    super.dispose();
  }

  void _change(VoidCallback change) => setState(() {
    change();
    failure = null;
  });

  Future<void> _save(Texts texts) => sendAndClose(() {
    final fee = _fee.trim().isEmpty ? 0 : parseMoney(_fee);
    if (fee == null) throw FormProblem(texts.feeBad);
    final terms = CardTermsInput(
      statementDay: _statementDay,
      annualFee: fee,
      feeDate: _feeDate,
      skipsUnrewarded: _skips,
      goals: [for (final goal in _goals) goal.read(texts)],
    );
    return ref.read(changesProvider).rewards((service) => service.saveTerms(widget.account.id, terms));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final small = context.styles.bodySmall;
    return FormPage(
      title: texts.billFeeGoals(widget.account.name),
      action: texts.save,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        OptionTile<int?>(
          icon: const IconTile(icon: LucideIcons.calendarClock, tint: 0),
          label: texts.billMadeOn,
          chosen: _statementDay,
          options: [(null, texts.lastDayMonth), for (var day = 1; day <= 31; day++) (day, texts.dayNumber('$day'))],
          onChosen: (day) => _change(() => _statementDay = day),
        ),
        Text(texts.limitsRestart, style: small),
        NumberField(
          key: const Key('fee'),
          label: texts.yearlyFeeIn,
          text: _fee,
          example: texts.noneWord,
          hint: Text(texts.feeWithTax, style: small),
          onChanged: (text) => _change(() => _fee = text),
        ),
        DayTile(
          label: texts.feeChargedOn,
          day: _feeDate,
          onChosen: (day) => _change(() => _feeDate = day),
          onCleared: () => _change(() => _feeDate = null),
        ),
        Text(texts.cardYearStarts, style: small),
        Heading(texts.goalsTitle, style: context.styles.titleMedium),
        Text(texts.goalsGives, style: small),
        for (final goal in _goals) _fields(texts, goal),
        Pills(
          children: [
            for (final kind in cardGoalKinds)
              if (kind != CardGoalKind.fee || _goals.every((goal) => goal.kind != kind))
                FilterPill(
                  icon: LucideIcons.plus,
                  label: cardGoalLook(texts, kind).label,
                  isOn: false,
                  onTap: () => _change(() => _goals.add(_Goal(kind))),
                ),
          ],
        ),
        if (_goals.isNotEmpty)
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(texts.leaveUnrewarded, style: context.styles.titleSmall),
            subtitle: Text(texts.leaveUnrewardedText, style: small),
            value: _skips,
            onChanged: (isOn) => _change(() => _skips = isOn),
          ),
      ],
    );
  }

  Widget _fields(Texts texts, _Goal goal) {
    final look = cardGoalLook(texts, goal.kind);
    return Panel(
      key: ObjectKey(goal),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 12,
        children: [
          Row(
            spacing: 12,
            children: [
              IconTile(icon: look.icon, tint: look.tint),
              Expanded(child: Text(look.label, style: context.styles.titleSmall)),
              IconButton(
                tooltip: texts.removeName(look.label),
                icon: const Icon(LucideIcons.trash2, size: 18),
                onPressed: () => _change(() {
                  _goals.remove(goal);
                  _removed.add(goal);
                }),
              ),
            ],
          ),
          NumberField(
            label: texts.spendIn,
            text: goal.spend,
            example: '1,00,000',
            onChanged: (text) => _change(() => goal.spend = text),
          ),
          ChoicePills<CardGoalPeriod>(
            title: texts.whichTime,
            options: cardGoalPeriods(texts),
            chosen: goal.period,
            onChosen: (period) => _change(() => goal.period = period),
          ),
          if (goal.kind != CardGoalKind.fee) ...[
            WordField(label: texts.whatYouGet, controller: goal.label, example: look.example),
            NumberField(label: texts.worthIn, text: goal.worth, onChanged: (text) => _change(() => goal.worth = text)),
          ],
        ],
      ),
    );
  }
}
