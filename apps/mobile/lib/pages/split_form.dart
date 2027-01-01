import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/services/shares.dart';
import 'package:richebutler/services/splitting_service.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/share_editor.dart';
import 'package:richebutler/widgets/split_parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show
        Account,
        AccountKind,
        EntryType,
        SharedEntry,
        SharedEntryInput,
        SpaceKind,
        SpaceRole,
        SplitGroup,
        SplitGroupDetail,
        Transaction;

/// The own space of whoever is signed in. What they pay for others leaves from there.
String ownSpaceOf(WidgetRef ref) =>
    ref.watch(signedInProvider).me.spaces.where((space) => space.kind == SpaceKind.private).firstOrNull?.id ?? '';

/// What is known before the form opens, such as what was typed before someone chose to split it.
typedef SplitDraft = ({String amount, String description, Day day, String? category, String? accountId});

/// Splits a new expense, or one that is there already in [row].
class SplitForm extends ConsumerStatefulWidget {
  const SplitForm({this.groupId, this.friends = const [], this.draft, this.row, super.key});

  final String? groupId;
  final List<SplitFriend> friends;
  final SplitDraft? draft;

  /// Keeps its amount, day, category and account.
  final Transaction? row;

  @override
  ConsumerState<SplitForm> createState() => _SplitFormState();
}

class _SplitFormState extends ConsumerState<SplitForm> with Sending {
  late Company _company = Company(groupId: widget.groupId, friends: widget.friends);
  Shares _shares = const Shares();
  String _paidBy = me;
  late String _amount = widget.draft?.amount ?? '';
  late final _description = TextEditingController(text: widget.draft?.description);
  late Day _day = widget.draft?.day ?? Day.today();
  late String? _category = widget.draft?.category;
  late String? _accountId = widget.draft?.accountId;

  @override
  void dispose() {
    _description.dispose();
    super.dispose();
  }

  void _change(VoidCallback change) => setState(() {
    change();
    failure = null;
  });

  Future<void> _chooseCompany() async {
    final chosen = await openForm<Company>(context, _WithPage(_company));
    if (chosen == null) return;
    _change(() {
      _company = chosen;
      _shares = const Shares();
      _paidBy = me;
    });
  }

  int get _total => widget.row?.amount.abs() ?? parseMoney(_amount) ?? 0;

  /// Shared expenses are kept in rupees, and nobody pays them out of their funds.
  static bool _canPay(Account account, String own) =>
      account.canEdit &&
      account.spaceId == own &&
      account.foreign == null &&
      const [AccountKind.bank, AccountKind.cash, AccountKind.card, AccountKind.other].contains(account.kind);

  Future<void> _save(Texts texts, List<Sharer> people, Account? account) => sendAndClose(() async {
    final row = widget.row;
    if (_total <= 0) throw FormProblem(texts.amountBad);
    if (people.length < 2) throw FormProblem(texts.chooseWhoSplit);
    final category = row?.category ?? _category ?? (throw FormProblem(texts.chooseCategory));
    final split = NewSplit(
      company: _company,
      day: row?.date ?? _day,
      description: row?.description ?? _description.text.trim(),
      amount: _total,
      category: category,
      paidBy: _paidBy,
      split: readShares(texts, _shares, people, _total),
      accountId: row == null && _paidBy == me ? account?.id : null,
      transactionId: row?.id,
    );
    await ref.read(changesProvider).splitting((service) => service.splitNow(split));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final row = widget.row;
    final own = ownSpaceOf(ref);
    final people = sharersOf(ref, _company);
    final accounts = ref.watch(accountsProvider);
    final payable = [
      for (final account in accounts.value ?? const <Account>[])
        if (_canPay(account, own)) account,
    ];
    final account = payable.where((account) => account.id == _accountId).firstOrNull ?? payable.firstOrNull;
    final groupId = _company.groupId;
    final group = groupId == null ? null : ref.watch(groupProvider(groupId));
    final others = people.where((person) => person.key != me).map((person) => person.name).join(', ');
    return FormPage(
      title: row == null ? texts.splitExpense : texts.splitThis,
      action: texts.saveAndSplit,
      isBusy: isBusy,
      failure: failure ?? group?.error ?? (row == null ? accounts.error : null),
      // Without the accounts, an expense that was paid now would end up in none of them.
      onSave: row == null && !accounts.hasValue ? null : () => _save(texts, people, account),
      children: [
        if (row == null) ...[
          BigAmount(label: texts.amount, text: _amount, onChanged: (text) => _change(() => _amount = text)),
          WordField(key: const Key('description'), label: texts.whatFor, controller: _description, maxLength: 200),
        ] else
          Panel(
            child: DetailRow(label: row.description, value: Facts.amount(context, _total)),
          ),
        ChoiceTile(
          icon: groupId == null || group?.value == null
              ? const IconTile(icon: LucideIcons.users, tint: 3)
              : GroupTile(group!.value!.name),
          label: texts.splitWith,
          value: group?.value?.name ?? (others.isEmpty ? texts.chooseGroupOrFriends : others),
          onTap: _chooseCompany,
        ),
        if (people.length > 1) ...[
          if (row == null)
            PersonTile(
              label: texts.paidByLabel,
              people: people,
              chosen: _paidBy,
              ownKey: me,
              onChosen: (key) => _change(() => _paidBy = key),
            ),
          ShareEditor(
            people: people,
            amount: _total,
            shares: _shares,
            onChanged: (shares) => _change(() => _shares = shares),
          ),
        ],
        if (row == null) ...[
          if (_paidBy == me && account != null)
            AccountTile(
              label: texts.from,
              account: account,
              accounts: payable,
              onChosen: (id) => _change(() => _accountId = id),
            ),
          CategoryTile(
            spaceId: own,
            type: EntryType.expense,
            chosen: _category,
            onChosen: (name) => _change(() => _category = name),
          ),
          DayTile(label: texts.date, day: _day, onChosen: (day) => _change(() => _day = day)),
        ],
      ],
    );
  }
}

/// Changes an expense that a group shares.
class SharedExpenseForm extends ConsumerStatefulWidget {
  const SharedExpenseForm(this.entry, {required this.group, super.key});

  final SharedEntry entry;
  final SplitGroupDetail group;

  @override
  ConsumerState<SharedExpenseForm> createState() => _SharedExpenseFormState();
}

class _SharedExpenseFormState extends ConsumerState<SharedExpenseForm> with Sending {
  late final List<Sharer> _people = [for (final person in widget.group.people) (key: person.id, name: person.name)];
  late Shares _shares = Shares.of(widget.entry, _people);
  late String _paidBy = widget.entry.paidById;
  late String _amount = typedMoney(widget.entry.amount);
  late final _description = TextEditingController(text: widget.entry.description);
  late Day _day = Day(widget.entry.date);
  late String _category = widget.entry.category;

  @override
  void dispose() {
    _description.dispose();
    super.dispose();
  }

  void _change(VoidCallback change) => setState(() {
    change();
    failure = null;
  });

  int get _total => parseMoney(_amount) ?? 0;

  Future<void> _save(Texts texts) => sendAndClose(() async {
    if (_total <= 0) throw FormProblem(texts.amountBad);
    final entry = SharedEntryInput(
      date: _day,
      description: _description.text.trim(),
      amount: _total,
      category: _category,
      paidById: _paidBy,
      split: readShares(texts, _shares, _people, _total),
      accountId: null,
    );
    await ref.read(changesProvider).splitting((service) => service.updateEntry(widget.entry.id, entry));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.changeEntry(widget.entry.description),
      action: texts.saveChanges,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        BigAmount(label: texts.amount, text: _amount, onChanged: (text) => _change(() => _amount = text)),
        WordField(key: const Key('description'), label: texts.whatFor, controller: _description, maxLength: 200),
        PersonTile(
          label: texts.paidByLabel,
          people: _people,
          chosen: _paidBy,
          ownKey: widget.group.me,
          onChosen: (key) => _change(() => _paidBy = key),
        ),
        ShareEditor(
          people: _people,
          amount: _total,
          shares: _shares,
          ownKey: widget.group.me,
          onChanged: (shares) => _change(() => _shares = shares),
        ),
        CategoryTile(
          spaceId: ownSpaceOf(ref),
          type: EntryType.expense,
          chosen: _category,
          onChosen: (name) => _change(() => _category = name),
        ),
        DayTile(label: texts.date, day: _day, onChosen: (day) => _change(() => _day = day)),
      ],
    );
  }
}

/// One of the people who share, such as the one who paid.
class PersonTile extends StatelessWidget {
  const PersonTile({
    required this.label,
    required this.people,
    required this.chosen,
    required this.ownKey,
    required this.onChosen,
    super.key,
  });

  final String label;
  final List<Sharer> people;
  final String chosen;

  /// Which of them is whoever is signed in.
  final String? ownKey;
  final ValueChanged<String> onChosen;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    String nameOf(Sharer person) => person.key == ownKey ? texts.you : person.name;
    final now = people.where((person) => person.key == chosen).firstOrNull;
    return ChoiceTile(
      icon: Avatar(now?.name ?? ''),
      label: label,
      value: now == null ? texts.someone : nameOf(now),
      onTap: () async {
        final key = await chooseFrom<String>(
          context,
          title: label,
          chosen: chosen,
          choices: [
            for (final person in people) Choice(value: person.key, icon: Avatar(person.name), title: nameOf(person)),
          ],
        );
        if (key != null) onChosen(key);
      },
    );
  }
}

/// Whom to split with: a group that is there, or any friends. Answers with the choice.
class _WithPage extends ConsumerStatefulWidget {
  const _WithPage(this.company);

  final Company company;

  @override
  ConsumerState<_WithPage> createState() => _WithPageState();
}

class _WithPageState extends ConsumerState<_WithPage> {
  late List<SplitFriend> _friends = widget.company.friends;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final groups = ref.watch(groupsProvider);
    final usable = [
      for (final group in groups.value ?? const <SplitGroup>[])
        if (group.role != SpaceRole.viewer && group.people > 1) group,
    ];
    return FormPage(
      title: texts.splitWith,
      action: texts.done,
      onSave: _friends.isEmpty ? null : () => Navigator.pop(context, Company(friends: _friends)),
      children: [
        if (groups.hasError && !groups.hasValue)
          Problem(text: failureText(texts, groups.error!), onRetry: () => ref.invalidate(groupsProvider))
        else if (!groups.hasValue)
          const Skeleton(height: 120)
        else
          Section(
            title: texts.groups,
            children: [
              for (final group in usable)
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: Sizes.side),
                  leading: GroupTile(group.name),
                  title: Text(group.name, style: context.styles.titleSmall),
                  subtitle: Text('${group.people} ${texts.peopleWord}', style: context.styles.bodySmall),
                  trailing: group.id == widget.company.groupId ? const Icon(LucideIcons.check, size: 18) : null,
                  selected: group.id == widget.company.groupId,
                  onTap: () => Navigator.pop(context, Company(groupId: group.id)),
                ),
              if (usable.isEmpty)
                Padding(
                  padding: const EdgeInsets.all(Sizes.side),
                  child: Text(texts.noGroup, style: context.styles.bodyMedium),
                ),
            ],
          ),
        Text(texts.orFriends, style: context.styles.titleSmall),
        FriendPills(chosen: _friends, onChanged: (friends) => setState(() => _friends = friends)),
      ],
    );
  }
}
