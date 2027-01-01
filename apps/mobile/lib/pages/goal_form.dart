import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, AccountHolds, AccountKind, Goal, GoalAccount, GoalEntryInput, GoalInput, Member, NewGoalInput;

/// Adds a goal, or changes one.
class GoalForm extends ConsumerStatefulWidget {
  const GoalForm({this.goal, super.key});

  final Goal? goal;

  @override
  ConsumerState<GoalForm> createState() => _GoalFormState();
}

class _GoalFormState extends ConsumerState<GoalForm> with Sending {
  late final _goal = widget.goal;
  late final _spaces = editableSpaces(ref);
  late String _spaceId = _goal?.spaceId ?? _spaces.first.id;
  late final _name = TextEditingController(text: _goal?.name);
  late String _amount = _goal == null ? '' : typedMoney(_goal.target);
  late Day? _day = _goal?.targetDate == null ? null : Day(_goal!.targetDate!);
  late final _linked = {for (final account in _goal?.accounts ?? const <GoalAccount>[]) account.id};

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _save(Texts texts, List<Account> free) => sendAndClose(() {
    final target = parseMoney(_amount) ?? 0;
    final name = _name.text.trim();
    if (name.isEmpty) throw FormProblem(texts.nameMissing);
    if (target <= 0) throw FormProblem(texts.targetInvalid);
    final accountIds = [
      for (final account in free)
        if (_linked.contains(account.id)) account.id,
    ];
    final id = _goal?.id;
    return ref
        .read(changesProvider)
        .planning(
          (service) => id == null
              ? service.addGoal(
                  NewGoalInput(spaceId: _spaceId, name: name, target: target, targetDate: _day, accountIds: accountIds),
                )
              : service.updateGoal(id, GoalInput(name: name, target: target, targetDate: _day, accountIds: accountIds)),
        );
  });

  Future<void> _delete(Texts texts, Goal goal) async {
    final isSure = await confirm(
      context,
      title: texts.deleteGoal,
      text: texts.deleteGoalText(goal.name),
      action: texts.delete,
    );
    if (!isSure || !mounted) return;
    final navigator = Navigator.of(context);
    final isGone = await send(() => ref.read(changesProvider).planning((service) => service.removeGoal(goal.id)));
    // The page of the goal below has nothing to show any more.
    if (isGone && mounted) {
      navigator
        ..pop()
        ..pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final accounts = ref.watch(accountsProvider);
    final goals = ref.watch(goalsProvider);
    // An account counts for one goal at a time.
    final taken = {
      for (final goal in goals.value ?? const <Goal>[])
        if (goal.id != _goal?.id && !goal.finished)
          for (final account in goal.accounts) account.id,
    };
    final free = [
      for (final account in accounts.value ?? const <Account>[])
        if (account.spaceId == _spaceId &&
            account.foreign == null &&
            account.kind != AccountKind.card &&
            account.kind != AccountKind.loan &&
            account.holds != AccountHolds.split &&
            !taken.contains(account.id))
          account,
    ];
    final today = Day.today();
    return FormPage(
      title: _goal == null ? texts.addGoal : texts.changeEntry(_goal.name),
      action: _goal == null ? texts.startSaving : texts.saveChanges,
      isBusy: isBusy,
      failure: failure ?? (accounts.hasValue ? null : accounts.error) ?? (goals.hasValue ? null : goals.error),
      // Without the lists, saving would quietly unlink the accounts.
      onSave: accounts.hasValue && goals.hasValue ? () => _save(texts, free) : null,
      children: [
        if (_goal == null)
          _Pills(
            title: texts.goalsEmpty,
            children: [
              for (final (name, icon) in [
                (texts.ideaTrip, LucideIcons.plane),
                (texts.ideaHome, LucideIcons.house),
                (texts.ideaCar, LucideIcons.car),
                (texts.ideaWedding, LucideIcons.heartHandshake),
                (texts.ideaStudies, LucideIcons.graduationCap),
                (texts.ideaRainy, LucideIcons.cloudRain),
              ])
                FilterPill(
                  label: name,
                  icon: icon,
                  isOn: _name.text == name,
                  onTap: () => setState(() {
                    _name.text = name;
                    failure = null;
                  }),
                ),
            ],
          ),
        TextField(
          key: const Key('name'),
          controller: _name,
          maxLength: 80,
          textCapitalization: TextCapitalization.sentences,
          decoration: InputDecoration(hintText: texts.giveName, counterText: ''),
          onChanged: (_) => setState(() => failure = null),
        ),
        const SizedBox.shrink(),
        BigAmount(
          label: texts.howMuchNeed,
          text: _amount,
          onChanged: (text) {
            _amount = text;
            clearFailure();
          },
        ),
        DayTile(
          label: texts.byWhen,
          day: _day,
          empty: texts.noRush,
          onChosen: (day) => setState(() => _day = day),
          onCleared: () => setState(() => _day = null),
        ),
        _Pills(
          children: [
            for (final (label, day) in [
              (texts.noRush, null),
              (texts.in6Months, today.plusMonths(6)),
              (texts.inAYear, today.plusMonths(12)),
              (texts.in3Years, today.plusMonths(36)),
            ])
              FilterPill(label: label, isOn: _day == day, onTap: () => setState(() => _day = day)),
          ],
        ),
        if (_goal == null && _spaces.length > 1)
          SpaceTile(
            label: texts.whoSaves,
            spaces: _spaces,
            chosen: _spaceId,
            onChosen: (id) => setState(() => _spaceId = id),
          ),
        if (free.isNotEmpty)
          Section(
            title: texts.accountsOnlyGoal,
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
                child: Text(texts.accountsOnlyGoalText, style: context.styles.bodySmall),
              ),
              for (final account in free)
                CheckboxListTile(
                  title: Text(account.name, style: context.styles.titleSmall),
                  subtitle: Align(
                    alignment: Alignment.centerLeft,
                    child: Amount(account.balance, format: AmountFormat.total, style: context.styles.bodySmall),
                  ),
                  value: _linked.contains(account.id),
                  onChanged: (isOn) =>
                      setState(() => (isOn ?? false) ? _linked.add(account.id) : _linked.remove(account.id)),
                ),
            ],
          ),
        if (_goal case final goal?)
          TextButton(
            style: TextButton.styleFrom(foregroundColor: context.colors.loss),
            onPressed: isBusy ? null : () => _delete(texts, goal),
            child: Text(texts.deleteGoal),
          ),
      ],
    );
  }
}

/// Writes down money that is put aside somewhere else.
class GoalEntryForm extends ConsumerStatefulWidget {
  const GoalEntryForm(this.goal, {super.key});

  final Goal goal;

  @override
  ConsumerState<GoalEntryForm> createState() => _GoalEntryFormState();
}

class _GoalEntryFormState extends ConsumerState<GoalEntryForm> with Sending {
  bool _isOut = false;
  String _amount = '';

  /// Empty for someone who is not in the list.
  late String? _person = ref.read(signedInProvider).me.name;
  String _other = '';
  Day _day = Day.today();

  Future<void> _save(Texts texts) => sendAndClose(() {
    final amount = parseMoney(_amount) ?? 0;
    if (amount <= 0) throw FormProblem(texts.amountInvalid);
    final person = (_person ?? _other).trim();
    if (person.isEmpty) throw FormProblem(texts.whoseMissing);
    final entry = GoalEntryInput(date: _day, person: person, amount: _isOut ? -amount : amount);
    return ref.read(changesProvider).planning((service) => service.addGoalEntry(widget.goal.id, entry));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final members = ref.watch(membersProvider(widget.goal.spaceId)).value ?? const <Member>[];
    // Everyone in the space, and whoever put something in before.
    final people = {
      ref.watch(signedInProvider).me.name,
      for (final member in members) member.name,
      for (final share in widget.goal.shares) share.person,
    }..remove(sharedMoney);
    return FormPage(
      title: widget.goal.name,
      action: texts.save,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        SegmentedButton(
          showSelectedIcon: false,
          segments: [
            ButtonSegment(value: false, label: ShrinkingText(texts.putAside)),
            ButtonSegment(value: true, label: ShrinkingText(texts.tookOut)),
          ],
          selected: {_isOut},
          onSelectionChanged: (chosen) => setState(() => _isOut = chosen.first),
        ),
        const SizedBox.shrink(),
        BigAmount(
          label: texts.amount,
          text: _amount,
          onChanged: (text) {
            _amount = text;
            clearFailure();
          },
        ),
        OptionTile<String?>(
          icon: const IconTile(icon: LucideIcons.userRound, tint: 0),
          label: texts.whoseMoney,
          chosen: _person,
          options: [for (final name in people) (name, name), (null, texts.someoneElse)],
          onChosen: (name) => setState(() => _person = name),
        ),
        if (_person == null)
          TextField(
            key: const Key('person'),
            maxLength: 80,
            textCapitalization: TextCapitalization.words,
            decoration: InputDecoration(hintText: texts.someoneElse, counterText: ''),
            onChanged: (text) {
              _other = text;
              clearFailure();
            },
          ),
        DayTile(label: texts.date, day: _day, onChosen: (day) => setState(() => _day = day)),
        Text(texts.goalEntryNote, style: context.styles.bodySmall),
      ],
    );
  }
}

class _Pills extends StatelessWidget {
  const _Pills({required this.children, this.title});

  final String? title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      if (title != null) ...[Text(title!, style: context.styles.titleSmall), const SizedBox(height: 8)],
      Wrap(spacing: 8, runSpacing: 8, children: children),
    ],
  );
}
