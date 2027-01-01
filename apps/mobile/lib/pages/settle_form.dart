import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/split_form.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/services/shares.dart';
import 'package:richebutler/services/splitting_service.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, AccountKind, Debt, SharedEntry, SharedEntryInput, SplitGroupDetail;

/// The own accounts that money can really leave or reach, or none of them for now.
class OwnAccountTile extends ConsumerWidget {
  const OwnAccountTile({required this.label, required this.chosen, required this.onChosen, super.key});

  final String label;
  final String? chosen;
  final ValueChanged<String?> onChosen;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final own = ownSpaceOf(ref);
    final accounts = [
      for (final account in ref.watch(accountsProvider).value ?? const <Account>[])
        if (account.spaceId == own &&
            account.foreign == null &&
            const [AccountKind.bank, AccountKind.cash, AccountKind.card].contains(account.kind))
          account,
    ];
    if (accounts.isEmpty) return const SizedBox.shrink();
    return OptionTile<String?>(
      icon: const IconTile(icon: LucideIcons.landmark, tint: 0),
      label: label,
      chosen: chosen,
      options: [(null, Texts.of(context).sayLater), for (final account in accounts) (account.id, account.name)],
      onChosen: onChosen,
    );
  }
}

/// Notes that someone in a group paid someone else back.
class SettleForm extends ConsumerStatefulWidget {
  const SettleForm(this.group, {this.debt, this.entry, super.key});

  final SplitGroupDetail group;

  /// What is open, to start with.
  final Debt? debt;

  /// The payment that is changed.
  final SharedEntry? entry;

  @override
  ConsumerState<SettleForm> createState() => _SettleFormState();
}

class _SettleFormState extends ConsumerState<SettleForm> with Sending {
  late final List<Sharer> _people = [for (final person in widget.group.people) (key: person.id, name: person.name)];
  late String _from = widget.entry?.paidById ?? widget.debt?.from ?? widget.group.me ?? _people.first.key;
  late String _to =
      widget.entry?.shares.firstOrNull?.personId ??
      widget.debt?.to ??
      _people.where((person) => person.key != widget.group.me).firstOrNull?.key ??
      '';
  late String _amount = switch (widget.entry?.amount ?? widget.debt?.amount) {
    null => '',
    final amount => typedMoney(amount),
  };
  late Day _day = switch (widget.entry?.date) {
    null => Day.today(),
    final day => Day(day),
  };
  String? _accountId;

  void _change(VoidCallback change) => setState(() {
    change();
    failure = null;
  });

  Future<void> _save(Texts texts, {required bool isMine}) => sendAndClose(() async {
    final amount = parseMoney(_amount) ?? 0;
    if (amount == 0) throw FormProblem(texts.paymentAmountBad);
    final payment = SharedEntryInput(
      date: _day,
      amount: amount,
      fromId: _from,
      toId: _to,
      accountId: isMine ? _accountId : null,
    );
    final entry = widget.entry;
    await ref
        .read(changesProvider)
        .splitting(
          (service) =>
              entry == null ? service.addEntry(widget.group.id, payment) : service.updateEntry(entry.id, payment),
        );
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final own = widget.group.me;
    final isMine = widget.entry == null && (_from == own || _to == own);
    return FormPage(
      title: texts.settleUp,
      action: widget.entry == null ? texts.notePayment : texts.saveChanges,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts, isMine: isMine),
      children: [
        BigAmount(label: texts.amount, text: _amount, onChanged: (text) => _change(() => _amount = text)),
        PersonTile(
          label: texts.whoPaidLabel,
          people: _people,
          chosen: _from,
          ownKey: own,
          onChosen: (key) => _change(() => _from = key),
        ),
        PersonTile(
          label: texts.whoReceived,
          people: _people,
          chosen: _to,
          ownKey: own,
          onChosen: (key) => _change(() => _to = key),
        ),
        DayTile(label: texts.date, day: _day, onChosen: (day) => _change(() => _day = day)),
        if (isMine) ...[
          OwnAccountTile(
            label: _from == own ? texts.fromYourAccount : texts.intoYourAccount,
            chosen: _accountId,
            onChosen: (id) => _change(() => _accountId = id),
          ),
          Text(texts.sayLaterHint, style: context.styles.bodySmall),
        ],
        Text(texts.payAsUsual, style: context.styles.bodySmall),
      ],
    );
  }
}

/// The payment that closes what is open with a friend in one group. Loads the group first.
class SettleWithFriend extends ConsumerWidget {
  const SettleWithFriend(this.groupId, {required this.friend, super.key});

  final String groupId;
  final SplitFriend friend;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final group = ref.watch(groupProvider(groupId));
    final detail = group.value;
    if (detail == null) {
      return Scaffold(
        appBar: AppBar(leading: const CloseButton(), title: BarTitle(texts.settleUp)),
        body: Padding(
          padding: const EdgeInsets.all(Sizes.side),
          child: group.hasError
              ? Problem(text: failureText(texts, group.error!), onRetry: () => ref.invalidate(groupProvider(groupId)))
              : const Skeleton(height: 220),
        ),
      );
    }
    final them = detail.people.where(friend.isSame).firstOrNull?.id;
    final pair = {detail.me, them};
    return SettleForm(
      detail,
      debt: detail.debts.where((debt) => pair.contains(debt.from) && pair.contains(debt.to)).firstOrNull,
    );
  }
}
