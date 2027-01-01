import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/rewards_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/reward_text.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show RewardCard, RewardCycle, RewardEntry, RewardEntryInput, RewardEntryKind, RewardKind;

/// Cashback has paise. Points are whole.
int? readReward(RewardKind kind, String text) => parseMoney(text, decimals: kind == RewardKind.points ? 0 : 2);

String typedReward(RewardKind kind, int value) => kind == RewardKind.points ? '$value' : typedMoney(value);

/// Compares what the bank gave with what was expected.
class ReceivedLine extends StatelessWidget {
  const ReceivedLine(this.cycle, this.kind, {super.key});

  final RewardCycle cycle;
  final RewardKind kind;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final received = cycle.received;
    if (received == null) return Text(texts.notCompared, style: context.styles.bodySmall);
    final missing = cycle.earned - received;
    return RewardText(
      (_, reward) =>
          texts.bankGave(reward(kind, received)) +
          switch (missing) {
            > 0 => texts.rewardLess(reward(kind, missing)),
            < 0 => texts.rewardMore(reward(kind, -missing)),
            _ => '',
          },
      style: context.styles.bodySmall!.copyWith(color: missing > 0 ? context.colors.due : null),
    );
  }
}

/// What came for the statement before, or any points such as a welcome gift.
class ReceivedForm extends ConsumerStatefulWidget {
  const ReceivedForm(this.card, {super.key});

  final RewardCard card;

  @override
  ConsumerState<ReceivedForm> createState() => _ReceivedFormState();
}

class _ReceivedFormState extends ConsumerState<ReceivedForm> with Sending {
  late final RewardKind _kind = widget.card.plan!.kind;
  late final RewardCycle? _cycle = switch (widget.card.last) {
    final last? when last.received == null && last.earned > 0 => last,
    _ => null,
  };
  late String _amount = _cycle == null ? '' : typedReward(_kind, _cycle.earned);
  late bool _isForCycle = _cycle != null;
  Day _day = Day.today();
  Day? _expiresOn;

  Future<void> _save(Texts texts) => sendAndClose(() {
    final amount = readReward(_kind, _amount);
    if (amount == null) throw FormProblem(texts.numberOrZero);
    return ref
        .read(changesProvider)
        .rewards(
          (service) => service.addEntry(
            widget.card.accountId,
            RewardEntryInput(
              date: _day,
              kind: RewardEntryKind.received,
              amount: amount,
              cycle: _isForCycle ? _cycle!.to : null,
              expiresOn: _expiresOn,
            ),
          ),
        );
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final isPoints = _kind == RewardKind.points;
    final months = widget.card.plan!.validMonths;
    return FormPage(
      title: '${texts.gaveFor} ${widget.card.account}',
      action: texts.save,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        if (_cycle case final cycle?)
          RewardText((_, reward) => texts.expectedFor(dayText(texts, cycle.to), reward(_kind, cycle.earned))),
        NumberField(
          key: const Key('reward'),
          label: isPoints ? texts.pointsGot : texts.bankGaveIn,
          text: _amount,
          decimals: isPoints ? 0 : 2,
          onChanged: (text) {
            _amount = text;
            clearFailure();
          },
        ),
        if (_cycle != null && isPoints)
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(texts.forThatStatement, style: context.styles.titleSmall),
            value: _isForCycle,
            onChanged: (isOn) => setState(() => _isForCycle = isOn),
          ),
        DayTile(label: texts.whenCame, day: _day, last: Day.today(), onChosen: (day) => setState(() => _day = day)),
        if (isPoints) ...[
          DayTile(
            label: texts.theyExpire,
            empty: texts.noneWord,
            day: _expiresOn,
            onChosen: (day) => setState(() => _expiresOn = day),
            onCleared: () => setState(() => _expiresOn = null),
          ),
          Text(months == null ? texts.toldBefore : texts.withoutDay('$months'), style: context.styles.bodySmall),
        ],
        Text(texts.onlyCompares, style: context.styles.bodySmall),
      ],
    );
  }
}

/// Points that were spent.
class UsedForm extends ConsumerStatefulWidget {
  const UsedForm(this.card, {super.key});

  final RewardCard card;

  @override
  ConsumerState<UsedForm> createState() => _UsedFormState();
}

class _UsedFormState extends ConsumerState<UsedForm> with Sending {
  String _amount = '';
  Day _day = Day.today();

  Future<void> _save(Texts texts) => sendAndClose(() {
    final amount = readReward(RewardKind.points, _amount) ?? 0;
    if (amount == 0) throw FormProblem(texts.howManyPoints);
    return ref
        .read(changesProvider)
        .rewards(
          (service) => service.addEntry(
            widget.card.accountId,
            RewardEntryInput(date: _day, kind: RewardEntryKind.used, amount: amount, cycle: null, expiresOn: null),
          ),
        );
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: '${texts.usePointsOf} ${widget.card.account}',
      action: texts.save,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        NumberField(
          key: const Key('reward'),
          label: texts.pointsUsed,
          text: _amount,
          decimals: 0,
          hint: Text(texts.firstExpire, style: context.styles.bodySmall),
          onChanged: (text) {
            _amount = text;
            clearFailure();
          },
        ),
        DayTile(label: texts.date, day: _day, last: Day.today(), onChosen: (day) => setState(() => _day = day)),
      ],
    );
  }
}

/// The statements before, and what was entered by hand.
class PastRewards extends ConsumerWidget {
  const PastRewards(this.card, {super.key});

  final RewardCard card;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final kind = card.plan!.kind;
    final cycles = ref.watch(rewardCyclesProvider(card.accountId));
    final entries = ref.watch(rewardEntriesProvider(card.accountId)).value ?? const <RewardEntry>[];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: Sizes.gap,
      children: [
        switch (cycles) {
          AsyncValue(:final value?) =>
            value.isEmpty
                ? const SizedBox.shrink()
                : Section(
                    title: texts.pastStatements,
                    children: [
                      for (final cycle in value) _Cycle(cycle, kind),
                      Padding(
                        padding: const EdgeInsets.all(Sizes.side),
                        child: Text(texts.pastRates, style: context.styles.bodySmall),
                      ),
                    ],
                  ),
          AsyncError(:final error) => Problem(
            text: failureText(texts, error),
            onRetry: () => ref.invalidate(rewardCyclesProvider(card.accountId)),
          ),
          _ => const Skeleton(height: 160),
        },
        if (entries.isNotEmpty)
          Section(
            title: texts.youEntered,
            children: [for (final entry in entries) _Entry(entry, kind, canEdit: card.canEdit)],
          ),
      ],
    );
  }
}

class _Cycle extends StatelessWidget {
  const _Cycle(this.cycle, this.kind);

  final RewardCycle cycle;
  final RewardKind kind;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    String short(String day) => Day(day).short(texts.localeName);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: WithEnd(
        end: Column(
          crossAxisAlignment: context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end,
          children: [
            RewardText((_, reward) => reward(kind, cycle.earned), style: context.styles.titleSmall),
            if (kind == RewardKind.points) Amount(cycle.worth, style: context.styles.bodySmall),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(texts.fromTo(short(cycle.from), short(cycle.to)), style: context.styles.titleSmall),
            RewardText((money, _) => texts.spentAmount(money(cycle.spent)), style: context.styles.bodySmall),
            if (cycle.received != null) ReceivedLine(cycle, kind),
          ],
        ),
      ),
    );
  }
}

/// Something entered by hand, with the way to take it out again.
class _Entry extends ConsumerStatefulWidget {
  const _Entry(this.entry, this.kind, {required this.canEdit});

  final RewardEntry entry;
  final RewardKind kind;
  final bool canEdit;

  @override
  ConsumerState<_Entry> createState() => _EntryState();
}

class _EntryState extends ConsumerState<_Entry> with Sending {
  Future<void> _remove(Texts texts) async {
    if (!await confirm(context, title: texts.removeEntry, action: texts.remove) || !mounted) return;
    await send(() => ref.read(changesProvider).rewards((service) => service.removeEntry(widget.entry.id)));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final entry = widget.entry;
    final expiresOn = entry.expiresOn;
    return Padding(
      padding: const EdgeInsets.only(left: Sizes.side, top: 6, bottom: 6),
      child: Row(
        children: [
          Expanded(
            child: WithEnd(
              end: RewardText((_, reward) => reward(widget.kind, entry.amount), style: context.styles.titleSmall),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    entry.kind == RewardEntryKind.received ? texts.receivedEntry : texts.usedWord,
                    style: context.styles.titleSmall,
                  ),
                  Text(
                    dayText(texts, entry.date) +
                        (expiresOn == null ? '' : texts.validUntilDay(dayText(texts, expiresOn))),
                    style: context.styles.bodySmall,
                  ),
                  FailureLine(failure),
                ],
              ),
            ),
          ),
          if (widget.canEdit)
            IconButton(
              tooltip: texts.remove,
              icon: const Icon(LucideIcons.trash2, size: 18),
              onPressed: isBusy ? null : () => _remove(texts),
            )
          else
            const SizedBox(width: Sizes.side),
        ],
      ),
    );
  }
}
