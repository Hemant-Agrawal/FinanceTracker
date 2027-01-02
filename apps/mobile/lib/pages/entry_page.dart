import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/account_form.dart';
import 'package:richebutler/pages/split_form.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/services/entry_draft.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/services/statement_opener.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/ids.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/money_input.dart';
import 'package:richebutler/widgets/motion.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/receipt_buttons.dart';
import 'package:richebutler_api/api.dart' show Account, CategoryKind, EntryType, Transaction;

Future<void> showAdd(
  BuildContext context, {
  EntryType type = EntryType.expense,
  Receipt? receipt,
  PhoneFile? receiptFile,
}) => Navigator.of(context).push(
  MaterialPageRoute<void>(
    fullscreenDialog: true,
    builder: (_) => EntryPage(type: type, receipt: receipt, receiptFile: receiptFile),
  ),
);

/// Adds a transaction, or changes one.
class EntryPage extends ConsumerStatefulWidget {
  const EntryPage({this.row, this.type = EntryType.expense, this.accountId, this.receipt, this.receiptFile, super.key});

  final Transaction? row;
  final EntryType type;

  /// Where a new one starts.
  final String? accountId;

  /// What was read from a bill that was chosen elsewhere, and the bill itself.
  final Receipt? receipt;
  final PhoneFile? receiptFile;

  @override
  ConsumerState<EntryPage> createState() => _EntryPageState();
}

class _EntryPageState extends ConsumerState<EntryPage> {
  late EntryDraft _draft = widget.row == null
      ? _filled(EntryDraft(type: widget.type, day: Day.today(), fromId: widget.accountId), widget.receipt)
      : EntryDraft.of(widget.row!);
  late Receipt? _receipt = widget.receipt;

  /// Kept with the transaction once it is saved.
  late final _bills = [?widget.receiptFile];

  /// A moment after the last letter, so not every letter asks the server for a category.
  Timer? _typing;
  late String _settled = _draft.description.trim();

  /// Made once, so pressing Save again after a lost connection does not add it twice.
  final _id = newId();
  late final _description = TextEditingController(text: _draft.description);

  bool _isBusy = false;
  EntryProblem? _problem;
  Object? _failure;

  @override
  void dispose() {
    _typing?.cancel();
    _description.dispose();
    super.dispose();
  }

  /// Only what was found on the bill. The rest stays as it is.
  static EntryDraft _filled(EntryDraft draft, Receipt? receipt) =>
      draft.copyWith(amount: receipt?.amount, description: receipt?.shop, day: receipt?.date);

  /// Whoever takes a photo of a bill most likely wants to keep it.
  void _readBill(Receipt receipt, PhoneFile file) {
    _bills.add(file);
    _receipt = receipt;
    _change(_filled(_draft, receipt));
    _description.text = _draft.description;
    _settled = _draft.description.trim();
  }

  void _describe(String text) {
    _change(_draft.copyWith(description: text));
    _typing?.cancel();
    _typing = Timer(const Duration(milliseconds: 400), () => setState(() => _settled = text.trim()));
  }

  /// From what was paid at this shop before. Only until someone chooses, and only one that is on the list.
  String? _suggested(EntryAccounts accounts) {
    final main = accounts.main;
    if (widget.row != null || _draft.isMove || _draft.category != null || main == null || _settled.length < 3) {
      return null;
    }
    final isIncome = _draft.type == EntryType.income;
    final name = ref.watch(
      suggestedCategoryProvider((
        spaceId: main.spaceId,
        kind: isIncome ? CategoryKind.income : CategoryKind.expense,
        text: _settled,
      )),
    );
    final categories = ref.watch(categoriesProvider(main.spaceId)).value;
    final offered = isIncome ? categories?.income : categories?.expense;
    return (offered?.contains(name.value) ?? false) ? name.value : null;
  }

  void _change(EntryDraft next) => setState(() {
    _draft = next;
    _problem = null;
    _failure = null;
  });

  void _changeType(EntryType type) => _change(
    _draft.copyWith(
      type: type,
      // The categories of money in and out are not the same.
      category: () => type == widget.row?.entryType && type != EntryType.transfer ? widget.row?.category : null,
    ),
  );

  Future<void> _chooseDay() async {
    final now = DateTime.now();
    final chosen = await showDatePicker(
      context: context,
      initialDate: _draft.day.forCalendar,
      firstDate: DateTime(1900),
      // The server refuses what is further ahead.
      lastDate: DateTime(now.year + 1, now.month, now.day, 12),
    );
    if (chosen != null) _change(_draft.copyWith(day: Day.of(chosen)));
  }

  /// Goes on in the form for splitting, with what was typed so far.
  void _split() => Navigator.of(context).pushReplacement(
    MaterialPageRoute<void>(
      fullscreenDialog: true,
      builder: (_) => SplitForm(
        draft: (
          amount: _draft.amount,
          description: _draft.description,
          day: _draft.day,
          category: _draft.category,
          accountId: _draft.fromId,
        ),
      ),
    ),
  );

  /// The transaction is saved by now, so a bill that cannot be kept is only said.
  Future<void> _keepBills(Changes changes) async {
    if (_bills.isEmpty) return;
    final messenger = ScaffoldMessenger.of(context);
    final texts = Texts.of(context);
    try {
      for (final bill in _bills) {
        await changes.files((service) => service.add(_id, bill));
      }
    } on Exception catch (failure) {
      messenger.showSnackBar(SnackBar(content: Text(texts.savedNotFiles(failureText(texts, failure)))));
    }
  }

  Future<void> _save(List<Account> all, String? suggested) async {
    // From what is typed now, which can be newer than what was drawn last.
    final accounts = _draft.copyWith(category: () => _draft.category ?? suggested).among(all);
    if (_isBusy || accounts.main == null) return;
    final navigator = Navigator.of(context);
    final changes = ref.read(changesProvider);
    setState(() {
      _problem = null;
      _failure = null;
    });
    try {
      final send = widget.row == null
          ? () => changes.money((service) => service.add(accounts.toNew(_id)))
          : () => changes.money((service) => service.update(widget.row!.id, accounts.toChanged()));
      // Reads what was typed first, so a mistake in it is said without asking the server.
      final sending = send();
      setState(() => _isBusy = true);
      await sending;
      if (mounted && widget.row == null) await _keepBills(changes);
      if (mounted) navigator.pop();
    } on InvalidEntry catch (invalid) {
      setState(() => _problem = invalid.problem);
    } on Exception catch (failure) {
      if (mounted) setState(() => _failure = failure);
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final row = widget.row;
    final accounts = ref.watch(accountsProvider);
    return Scaffold(
      appBar: AppBar(
        leading: const CloseButton(),
        title: Text(row == null ? texts.add : texts.changeEntry(fixedName(texts, row.description))),
      ),
      body: SafeArea(
        // The bar with the button goes to the edges, and keeps clear of them by itself.
        bottom: false,
        left: false,
        right: false,
        child: switch (accounts) {
          AsyncValue(:final value?) => _form(texts, value),
          AsyncError(:final error) => _Narrow(
            child: Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(accountsProvider)),
          ),
          _ => const _Narrow(
            child: Padding(padding: EdgeInsets.all(Sizes.side), child: Skeleton(height: 220)),
          ),
        },
      ),
    );
  }

  Widget _form(Texts texts, List<Account> all) {
    final row = widget.row;
    if (row != null && EntryAccounts.isWithGroup(row, all)) {
      return Message(icon: LucideIcons.split, text: texts.withGroupNote);
    }
    final accounts = _draft.among(all);
    final main = accounts.main;
    if (main == null) {
      return const StartWithAccount();
    }
    final isFixed = _draft.isFromBank || _draft.isDivided;
    final error = _errorText(texts, accounts);
    final suggested = _suggested(accounts);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: _Narrow(
            child: Cascade(
              child: ListView(
                // The number pad of an iPhone has no key to close it.
                keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                padding: const EdgeInsets.all(Sizes.side),
                children: arriving([
                  _money(texts, accounts, isFixed: isFixed),
                  const SizedBox(height: Sizes.gap),
                  if (_draft.isFromBank) _Note(texts.fromBankNote),
                  if (_draft.isDivided) _Note(texts.dividedNote),
                  ChoiceTile(
                    icon: const IconTile(icon: LucideIcons.calendar, tint: 0),
                    label: texts.date,
                    value: _draft.day == Day.today()
                        ? '${texts.today}, ${_draft.day.full(texts.localeName)}'
                        : _draft.day.full(texts.localeName),
                    onTap: _draft.isFromBank ? null : _chooseDay,
                  ),
                  const SizedBox(height: Sizes.gap),
                  AccountTile(
                    label: _draft.type == EntryType.income ? texts.into : texts.from,
                    account: main,
                    accounts: accounts.usable,
                    isFixed: accounts.isMainFixed,
                    onChosen: (id) => _change(
                      _draft.type == EntryType.income ? _draft.copyWith(toId: id) : _draft.copyWith(fromId: id),
                    ),
                  ),
                  if (_draft.isMove) ...[
                    const SizedBox(height: Sizes.gap),
                    if (accounts.receiver case final receiver?)
                      AccountTile(
                        label: texts.to,
                        account: receiver,
                        accounts: accounts.receivers,
                        isFixed: accounts.isReceiverFixed,
                        onChosen: (id) => _change(_draft.copyWith(toId: id)),
                      )
                    else
                      _Note(row == null ? texts.needSecondAccount : texts.needSecondInSpace),
                    if (accounts.crossesSpaces)
                      _Note(texts.goesToSpace(spaceTitle(texts, accounts.receiver!.spaceName))),
                  ] else if (!_draft.isDivided) ...[
                    const SizedBox(height: Sizes.gap),
                    CategoryTile(
                      spaceId: main.spaceId,
                      type: _draft.type,
                      chosen: _draft.category ?? suggested,
                      onChosen: (name) => _change(_draft.copyWith(category: () => name)),
                    ),
                  ],
                  if (row == null && _draft.type == EntryType.expense && ref.watch(hasSplittingProvider)) ...[
                    const SizedBox(height: Sizes.gap),
                    Align(
                      alignment: AlignmentDirectional.centerStart,
                      child: TextButton.icon(
                        onPressed: _split,
                        icon: const Icon(LucideIcons.split, size: 16),
                        label: Text(texts.splitThisExpense),
                      ),
                    ),
                  ],
                  if (accounts.needsArrived) ...[
                    const SizedBox(height: Sizes.side),
                    _AmountField(
                      label: texts.arrivedIn(accounts.receiver!.name, accounts.arrivedCurrency),
                      text: _draft.arrived,
                      currency: accounts.arrivedCurrency,
                      decimals: accounts.arrivedDecimals,
                      onChanged: (text) => _change(_draft.copyWith(arrived: text)),
                    ),
                  ],
                  if (accounts.asksWorth) ...[
                    const SizedBox(height: Sizes.side),
                    _AmountField(
                      label: texts.worthLabel,
                      hint: texts.worthHint,
                      text: _draft.worth,
                      onChanged: (text) => _change(_draft.copyWith(worth: text)),
                    ),
                  ],
                ]),
              ),
            ),
          ),
        ),
        Material(
          color: context.colors.surface,
          child: SafeArea(
            top: false,
            minimum: const EdgeInsets.all(Sizes.gap),
            child: _Narrow(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (error != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Semantics(
                        liveRegion: true,
                        child: Text(error, style: context.styles.bodyMedium!.copyWith(color: context.colors.loss)),
                      ),
                    ),
                  FilledButton(
                    onPressed: _isBusy || (_draft.isMove && accounts.receiver == null)
                        ? null
                        : () => _save(all, suggested),
                    child: Text(_isBusy ? texts.saving : (row == null ? texts.save : texts.saveChanges)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  /// The kind, the big number and what it was for, in the colour the transaction gets in the list.
  Widget _money(Texts texts, EntryAccounts accounts, {required bool isFixed}) {
    final colors = context.colors;
    final (color, tone) = switch (_draft.type) {
      EntryType.income => (colors.gain, colors.tones.gain),
      EntryType.transfer => (colors.accent, colors.tones.moved),
      _ => (colors.loss, colors.tones.loss),
    };
    return Panel(
      color: tone,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SegmentedButton<EntryType>(
            showSelectedIcon: false,
            segments: [
              ButtonSegment(value: EntryType.expense, label: ShrinkingText(texts.typeSpent)),
              ButtonSegment(value: EntryType.income, label: ShrinkingText(texts.typeReceived)),
              ButtonSegment(value: EntryType.transfer, label: ShrinkingText(texts.typeMoved)),
            ],
            selected: {_draft.type},
            // A divided payment keeps its kind, because its categories fit no other.
            onSelectionChanged: _draft.isDivided ? null : (chosen) => _changeType(chosen.first),
          ),
          const SizedBox(height: Sizes.side),
          Row(
            children: [
              Text(symbolOf(accounts.currency), style: context.styles.headlineLarge!.copyWith(color: color)),
              const SizedBox(width: 4),
              Expanded(
                child: Semantics(
                  label: '${texts.amount}, ${accounts.currency}',
                  // A new one with each bill, because a field never changes what stands in it.
                  child: KeyedSubtree(
                    key: ObjectKey(_receipt),
                    child: MoneyInput(
                      key: const Key('amount'),
                      text: _draft.amount,
                      currency: accounts.currency,
                      decimals: accounts.decimals,
                      isEnabled: !isFixed,
                      autofocus: widget.row == null && _receipt == null,
                      style: context.styles.headlineLarge!.copyWith(color: color),
                      decoration: InputDecoration(
                        hintText: '0',
                        hintStyle: context.styles.headlineLarge!.copyWith(color: colors.muted),
                        border: InputBorder.none,
                        enabledBorder: InputBorder.none,
                        disabledBorder: InputBorder.none,
                        focusedBorder: InputBorder.none,
                        contentPadding: EdgeInsets.zero,
                      ),
                      onChanged: (text) => _change(_draft.copyWith(amount: text)),
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: Sizes.gap),
          TextField(
            key: const Key('description'),
            controller: _description,
            maxLength: 200,
            buildCounter: (_, {required currentLength, required isFocused, required maxLength}) => null,
            textCapitalization: TextCapitalization.sentences,
            textInputAction: TextInputAction.done,
            style: context.styles.bodyLarge,
            decoration: InputDecoration(
              hintText: switch (_draft.type) {
                EntryType.income => texts.whereFrom,
                EntryType.transfer => texts.whatIsItFor,
                _ => texts.whatFor,
              },
            ),
            onChanged: _describe,
          ),
          if (widget.row == null && _draft.type == EntryType.expense && accounts.currency == rupee) ...[
            ReceiptButtons(receipt: _receipt, onRead: _readBill),
            for (final bill in _bills)
              Row(
                children: [
                  Icon(LucideIcons.paperclip, size: 14, color: colors.muted),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(bill.name, style: context.styles.bodySmall, overflow: TextOverflow.ellipsis),
                  ),
                  IconButton(
                    tooltip: texts.remove,
                    onPressed: () => setState(() => _bills.remove(bill)),
                    icon: const Icon(LucideIcons.x, size: 14),
                  ),
                ],
              ),
          ],
        ],
      ),
    );
  }

  String? _errorText(Texts texts, EntryAccounts accounts) => switch ((_problem, _failure)) {
    (EntryProblem.amount, _) => texts.amountInvalid,
    (EntryProblem.description, _) => texts.descriptionMissing,
    (EntryProblem.category, _) => texts.chooseCategory,
    (EntryProblem.secondAccount, _) => texts.needSecondAccount,
    (EntryProblem.arrived, _) => texts.arrivedMissing(accounts.receiver?.name ?? ''),
    (EntryProblem.worth, _) => texts.worthInvalid,
    (null, final Object failure) => failureText(texts, failure),
    (null, null) => null,
  };
}

/// Fields as wide as the screen are hard to read on a tablet.
class _Narrow extends StatelessWidget {
  const _Narrow({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => SafeArea(
    top: false,
    bottom: false,
    child: Center(
      heightFactor: 1,
      child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 560), child: child),
    ),
  );
}

class _Note extends StatelessWidget {
  const _Note(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 8),
    child: Text(text, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted)),
  );
}

class _AmountField extends StatelessWidget {
  const _AmountField({
    required this.label,
    required this.text,
    required this.onChanged,
    this.hint,
    this.currency = rupee,
    this.decimals = 2,
  });

  final String label;
  final String? hint;
  final String text;
  final String currency;
  final int decimals;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) => MoneyInput(
    text: text,
    currency: currency,
    decimals: decimals,
    style: context.styles.bodyLarge,
    decoration: InputDecoration(
      labelText: label,
      helperText: hint,
      prefixText: symbolOf(currency),
      floatingLabelBehavior: FloatingLabelBehavior.always,
    ),
    onChanged: onChanged,
  );
}
