import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/account_form.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/bill_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, AccountHolds, AccountKind, Bill, BillInput, BillKind, EntryType, Frequency, Member;

typedef BillStart = ({BillKind kind, String spaceId, String? name, int? amount, String? targetId});

/// Adds a bill, SIP or expected income, or changes one.
class BillForm extends ConsumerStatefulWidget {
  const BillForm({this.bill, this.start, super.key});

  final Bill? bill;

  /// What a new one starts with, when it is clear what it is for.
  final BillStart? start;

  @override
  ConsumerState<BillForm> createState() => _BillFormState();
}

class _BillFormState extends ConsumerState<BillForm> with Sending {
  late final _bill = widget.bill;
  late BillKind _kind = _bill?.kind ?? widget.start?.kind ?? BillKind.bill;
  late String _amount = switch (_bill?.amount ?? widget.start?.amount) {
    final amount? => typedMoney(amount),
    _ => '',
  };
  late final _name = TextEditingController(text: _bill?.name ?? widget.start?.name);
  late String? _accountId = _bill?.accountId;
  late String? _targetId = _bill == null
      ? widget.start?.targetId
      : _bill.isMove
      ? _bill.targetId
      : null;
  late String _category = _bill != null && !_bill.isMove ? _bill.target : 'Bills';
  late Frequency _frequency = _bill?.frequency ?? Frequency.monthly;
  late Day _nextDue = _bill?.due ?? Day.today();
  late Day? _end = _bill?.endDate == null ? null : Day(_bill!.endDate!);
  late int _remind = _bill?.remindDaysBefore ?? 3;

  /// Empty for every owner of the space.
  late String? _responsibleId = _bill == null ? ref.read(signedInProvider).me.id : _bill.responsibleId;

  bool get _isMove => _kind == BillKind.sip || _kind == BillKind.card;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  void _changeKind(BillKind next) => setState(() {
    // Spending and income have different categories.
    if ((next == BillKind.income) != (_kind == BillKind.income)) {
      _category = next == BillKind.income ? 'Salary' : 'Bills';
    }
    _kind = next;
  });

  Future<void> _chooseKind(Texts texts) async {
    final chosen = await chooseFrom<BillKind>(
      context,
      title: texts.whatIsIt,
      chosen: _kind,
      choices: [
        for (final kind in billKinds)
          Choice(
            value: kind,
            icon: IconTile(icon: billLook(texts, kind).icon, tint: billLook(texts, kind).tint),
            title: billLook(texts, kind).label,
          ),
      ],
    );
    if (chosen != null && mounted) _changeKind(chosen);
  }

  /// The accounts it can be paid from. One that is there already stays in its space.
  List<Account> _payable(List<Account> all) => [
    for (final account in all)
      if (account.canEdit &&
          account.foreign == null &&
          account.holds != AccountHolds.split &&
          account.kind != AccountKind.loan &&
          (_kind != BillKind.income || account.kind != AccountKind.card) &&
          // Nobody pays bills out of their funds.
          (account.kind != AccountKind.investment || account.id == _bill?.accountId) &&
          _isInSpace(account))
        account,
  ];

  bool _isInSpace(Account account) {
    final spaceId = _bill?.spaceId ?? widget.start?.spaceId;
    return spaceId == null || account.spaceId == spaceId;
  }

  List<Account> _targets(List<Account> all, Account? from) => [
    for (final account in all)
      if (account.canEdit &&
          account.foreign == null &&
          account.spaceId == from?.spaceId &&
          account.kind == (_kind == BillKind.sip ? AccountKind.investment : AccountKind.card) &&
          account.id != from?.id)
        account,
  ];

  Future<void> _save(Texts texts, Account account, Account? target, List<Member> people) => sendAndClose(() {
    final amount = parseMoney(_amount) ?? 0;
    if (amount <= 0) throw FormProblem(texts.amountInvalid);
    final name = _name.text.trim();
    if (name.isEmpty) throw FormProblem(texts.nameMissing);
    final input = BillInput(
      name: name,
      kind: _kind,
      amount: amount,
      accountId: account.id,
      toAccountId: _isMove ? target?.id : null,
      toNewAccount: _kind == BillKind.sip && target == null ? texts.kindFunds : null,
      category: _isMove ? null : _category,
      frequency: _frequency,
      nextDue: _nextDue,
      endDate: _frequency == Frequency.once ? null : _end,
      remindDaysBefore: _remind,
      responsibleId: people.any((member) => member.userId == _responsibleId) ? _responsibleId : null,
    );
    final id = _bill?.id;
    return ref
        .read(changesProvider)
        .planning((service) => id == null ? service.addBill(input) : service.updateBill(id, input));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final look = billLook(texts, _kind);
    final accounts = ref.watch(accountsProvider);
    final all = accounts.value ?? const <Account>[];
    final payable = _payable(all);
    final account = payable.where((item) => item.id == _accountId).firstOrNull ?? payable.firstOrNull;
    final targets = _targets(all, account);
    final target = targets.where((item) => item.id == _targetId).firstOrNull ?? targets.firstOrNull;
    final members = account == null ? null : ref.watch(membersProvider(account.spaceId));
    final people = members?.value ?? const <Member>[];
    // A SIP needs no account first. Its funds come later, with the statement.
    final hasNoTarget = _isMove && target == null && _kind != BillKind.sip;
    final isReady = account != null && !hasNoTarget && members!.hasValue;
    const bell = IconTile(icon: LucideIcons.bell, tint: 4);
    return FormPage(
      title: _bill == null ? texts.addBill : texts.changeEntry(_bill.name),
      action: _bill == null ? texts.add : texts.saveChanges,
      isBusy: isBusy,
      failure: failure ?? (accounts.hasValue ? members?.error : accounts.error),
      onSave: isReady ? () => _save(texts, account, target, people) : null,
      children: [
        if (accounts.hasValue && payable.isEmpty) const StartWithAccount(),
        ChoiceTile(
          icon: IconTile(icon: look.icon, tint: look.tint),
          label: texts.whatIsIt,
          value: look.label,
          onTap: () => _chooseKind(texts),
        ),
        const SizedBox.shrink(),
        BigAmount(
          label: texts.usualAmount,
          text: _amount,
          onChanged: (text) {
            _amount = text;
            clearFailure();
          },
        ),
        TextField(
          key: const Key('name'),
          controller: _name,
          maxLength: 100,
          textCapitalization: TextCapitalization.sentences,
          decoration: InputDecoration(hintText: look.hint, counterText: ''),
          onChanged: (_) => clearFailure(),
        ),
        DayTile(
          label: _kind == BillKind.income ? texts.whenNext : texts.nextPayment,
          day: _nextDue,
          onChosen: (day) => setState(() => _nextDue = day),
        ),
        OptionTile(
          icon: const IconTile(icon: LucideIcons.repeat, tint: 5),
          label: texts.howOften,
          chosen: _frequency,
          options: frequencies(texts),
          onChosen: (frequency) => setState(() => _frequency = frequency),
        ),
        if (account != null)
          AccountTile(
            label: _kind == BillKind.income ? texts.comesInto : texts.paidFrom,
            account: account,
            accounts: payable,
            onChosen: (id) => setState(() => _accountId = id),
          ),
        if (_isMove && target != null)
          AccountTile(
            label: _kind == BillKind.sip ? texts.goesInto : texts.paysOff,
            account: target,
            accounts: targets,
            onChosen: (id) => setState(() => _targetId = id),
          )
        else if (hasNoTarget && account != null)
          Text(texts.cardNeeds, style: context.styles.bodyMedium!.copyWith(color: context.colors.due))
        else if (_isMove && account != null)
          Text(texts.sipMakes, style: context.styles.bodyMedium)
        else if (account != null)
          CategoryTile(
            spaceId: account.spaceId,
            type: _kind == BillKind.income ? EntryType.income : EntryType.expense,
            chosen: _category,
            onChosen: (name) => setState(() => _category = name),
          ),
        OptionTile(
          icon: bell,
          label: texts.remindMe,
          chosen: _remind,
          options: [
            for (final days in {0, 1, 2, 3, 5, 7, 14, 30, _remind}.toList()..sort())
              (
                days,
                switch (days) {
                  0 => texts.onTheDay,
                  1 => texts.dayBefore,
                  _ => texts.daysBefore('$days'),
                },
              ),
          ],
          onChosen: (days) => setState(() => _remind = days),
        ),
        if (people.length > 1)
          OptionTile<String?>(
            icon: bell,
            label: texts.whoReminders,
            chosen: people.any((member) => member.userId == _responsibleId) ? _responsibleId : null,
            options: [for (final member in people) (member.userId, member.name), (null, texts.everyOwner)],
            onChosen: (id) => setState(() => _responsibleId = id),
          ),
        if (_frequency != Frequency.once)
          DayTile(
            label: texts.untilOptional,
            day: _end,
            onChosen: (day) => setState(() => _end = day),
            onCleared: () => setState(() => _end = null),
          ),
      ],
    );
  }
}
