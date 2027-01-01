import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/account_form.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/services/wallet_choices.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/currency.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/holding_import_parts.dart';
import 'package:richebutler/widgets/import_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show
        Account,
        CategoryKind,
        ImportResult,
        NewWalletKind,
        WalletCategory,
        WalletCategoryInput,
        WalletCheck,
        WalletChoicesInput,
        WalletFile;

/// Moved money is two rows in the file, but one transaction.
String _entries(Texts texts, int count) =>
    count == 1 ? texts.oneTransaction : texts.manyTransactions(groupDigits('$count'));

/// Where each account and category of a Wallet file goes. Closes with what was imported.
class WalletChoicesPage extends ConsumerStatefulWidget {
  const WalletChoicesPage({
    required this.fileName,
    required this.text,
    required this.spaceId,
    required this.found,
    super.key,
  });

  final String fileName;

  /// The file as CSV.
  final String text;
  final String spaceId;
  final WalletFile found;

  @override
  ConsumerState<WalletChoicesPage> createState() => _WalletChoicesPageState();
}

class _WalletChoicesPageState extends ConsumerState<WalletChoicesPage> with Sending {
  static const _page = 50;

  late final _drafts = [for (final account in widget.found.accounts) WalletDraft(account, widget.found.accounts)];
  late final _categories = {for (final item in widget.found.categories) item.key: item.suggestion ?? item.name};
  WalletCheck? _check;
  final _anyway = <int>{};
  int _shown = _page;

  /// A changed choice can change which rows are new.
  void _change(VoidCallback change) => setState(() {
    change();
    _check = null;
    _anyway.clear();
    failure = null;
  });

  WalletChoicesInput _choices(Texts texts) {
    if (_drafts.every((draft) => draft.target == WalletTarget.skip)) throw FormProblem(texts.chooseOneAccount);
    try {
      return WalletChoicesInput(
        spaceId: widget.spaceId,
        text: widget.text,
        accounts: [for (final draft in _drafts) draft.toInput()],
        categories: [
          for (final MapEntry(:key, :value) in _categories.entries) WalletCategoryInput(key: key, name: value),
        ],
      );
    } on WalletMistake catch (mistake) {
      final name = mistake.account.name;
      throw FormProblem(switch (mistake.problem) {
        WalletProblem.name => texts.nameFor(name),
        WalletProblem.balance => texts.balanceFor(name),
        WalletProblem.rate => texts.rateInvalid(currencyName(texts, mistake.account.currency)),
      });
    }
  }

  Future<void> _look(Texts texts) => send(() async {
    final check = await ref.read(importServiceProvider).checkWallet(_choices(texts));
    if (mounted) setState(() => _check = check);
  });

  Future<void> _import(Texts texts) async {
    final navigator = Navigator.of(context);
    ImportResult? result;
    final isDone = await send(
      () => ref
          .read(changesProvider)
          .imports(
            (service) async =>
                result = await service.importWallet(_choices(texts), widget.fileName, _anyway.toList()..sort()),
          ),
    );
    if (isDone && mounted) navigator.pop(result);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final WalletFile(:from, :to, :rows, :leftOut, :labelled, :categories) = widget.found;
    final check = _check;
    final total = check == null ? 0 : check.added + _anyway.length;
    String day(String day) => Day(day).full(texts.localeName);
    return FormPage(
      title: widget.fileName,
      isBusy: isBusy,
      busyText: check == null ? texts.lookingNow : texts.importing,
      failure: failure,
      action: check == null ? texts.checkNew : texts.importCountOf(_entries(texts, total)),
      onSave: check == null
          ? () => _look(texts)
          : total == 0
          ? null
          : () => _import(texts),
      children: [
        Text(texts.fileSpan(rowsText(texts, rows), day(from), day(to)), style: context.styles.titleSmall),
        if (leftOut > 0) Text(texts.rowsUnusable(rowsText(texts, leftOut)), style: context.styles.bodyMedium),
        if (labelled > 0) Text(texts.rowsLabelled(rowsText(texts, labelled)), style: context.styles.bodyMedium),
        for (final draft in _drafts)
          _AccountChoice(draft, spaceId: widget.spaceId, onChange: isBusy ? null : _change, key: ObjectKey(draft)),
        if (categories.isNotEmpty)
          Section(
            title: texts.categoriesTitle,
            children: [
              for (final item in categories)
                Padding(
                  padding: const EdgeInsets.all(12),
                  child: _CategoryChoice(
                    item,
                    spaceId: widget.spaceId,
                    chosen: _categories[item.key]!,
                    onChosen: (name) => _change(() => _categories[item.key] = name),
                  ),
                ),
            ],
          ),
        if (check != null) ..._checked(texts, check),
      ],
    );
  }

  String? _nameOf(String? accountId) => [
    for (final account in ref.read(accountsProvider).value ?? const <Account>[])
      if (account.id == accountId) account.name,
  ].firstOrNull;

  List<Widget> _checked(Texts texts, WalletCheck check) => [
    Semantics(
      liveRegion: true,
      child: Section(
        title: texts.whatHappens,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  check.added == 0 ? texts.nothingIsNew : texts.willBeAdded(_entries(texts, check.added)),
                  style: context.styles.titleSmall,
                ),
                if (check.imported > 0)
                  Text(texts.cameInBefore(_entries(texts, check.imported)), style: context.styles.bodyMedium),
                if (check.similar.isNotEmpty)
                  Text(texts.looksKnown(_entries(texts, check.similar.length)), style: context.styles.bodyMedium),
              ],
            ),
          ),
          for (final draft in _drafts)
            if (check.accounts.where((one) => one.key == draft.account.key).firstOrNull case final into?)
              FoundRow(
                name: switch (draft.target) {
                  WalletTarget.create => draft.name.trim(),
                  _ => _nameOf(draft.accountId) ?? draft.account.name,
                },
                about: [
                  if (draft.target == WalletTarget.create) texts.accountNew else texts.accountYouHave,
                  texts.fromAccount(draft.account.name),
                ].join(', '),
                trailing: _entries(texts, into.added),
              ),
          if (check.newCategories.isNotEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 8),
              child: Text(
                texts.newCategories(check.newCategories.map((name) => categoryTitle(texts, name)).join(', ')),
                style: context.styles.bodyMedium,
              ),
            ),
          for (final item in check.similar.take(_shown))
            FoundRow(
              name: item.description,
              about: texts.similarLine(
                Day(item.date).full(texts.localeName),
                item.account,
                item.like.description,
                Day(item.like.date).full(texts.localeName),
              ),
              trailing: formatSigned(item.amount, currency: item.currency, decimals: item.decimals),
              isChosen: _anyway.contains(item.line),
              onChanged: isBusy
                  ? null
                  : (isChosen) => setState(() => isChosen ? _anyway.add(item.line) : _anyway.remove(item.line)),
            ),
          if (check.similar.length > _shown)
            TextButton(onPressed: () => setState(() => _shown += _page * 4), child: Text(texts.showMore)),
        ],
      ),
    ),
  ];
}

/// An account of the file: into one that is here, into a new one, or left out.
class _AccountChoice extends ConsumerWidget {
  const _AccountChoice(this.draft, {required this.spaceId, required this.onChange, super.key});

  final WalletDraft draft;
  final String spaceId;
  final void Function(VoidCallback change)? onChange;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final account = draft.account;
    final isForeign = account.currency != rupee;
    final currency = currencyName(texts, account.currency);
    // What funds, shares and shared expenses add up to is worked out from them, so nothing else belongs there.
    final here = [
      for (final other in ref.watch(accountsProvider).value ?? const <Account>[])
        if (other.spaceId == spaceId && other.holds == null && moneyOf(other).currency == account.currency) other,
    ];
    void change(VoidCallback change) => onChange?.call(change);
    return Section(
      title: account.name,
      children: [
        Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 12,
            children: [
              Text(
                isForeign ? texts.rowsIn(rowsText(texts, account.rows), currency) : rowsText(texts, account.rows),
                style: context.styles.bodySmall,
              ),
              OptionTile<(WalletTarget, String?)>(
                icon: const IconTile(icon: LucideIcons.landmark, tint: 0),
                label: texts.whereGoes(account.name),
                chosen: (draft.target, draft.target == WalletTarget.existing ? draft.accountId : null),
                options: [
                  ((WalletTarget.create, null), texts.accountNew),
                  for (final other in here) ((WalletTarget.existing, other.id), other.name),
                  ((WalletTarget.skip, null), texts.leaveOut),
                ],
                onChosen: (chosen) => change(() {
                  draft
                    ..target = chosen.$1
                    ..accountId = chosen.$2;
                }),
              ),
              if (draft.target == WalletTarget.create) ...[
                _NameField(text: draft.name, onChanged: (text) => change(() => draft.name = text)),
                OptionTile<NewWalletKind>(
                  icon: const IconTile(icon: LucideIcons.shapes, tint: 1),
                  label: texts.kindLabel,
                  chosen: draft.kind,
                  options: [
                    (NewWalletKind.bank, texts.kindBank),
                    (NewWalletKind.cash, texts.kindCash),
                    (NewWalletKind.card, texts.kindCard),
                    (NewWalletKind.other, texts.kindOther),
                  ],
                  onChosen: (kind) => change(() => draft.become(kind)),
                ),
                NumberField(
                  key: Key('balance ${account.key}'),
                  label: draft.kind == NewWalletKind.card ? texts.owedToday : texts.inItToday,
                  text: draft.balance,
                  decimals: account.decimals,
                  sign: symbolOf(account.currency),
                  hint: Text(texts.walletBalanceHint, style: context.styles.bodySmall),
                  onChanged: (text) => change(() => draft.balance = text),
                ),
                CheckboxListTile(
                  value: draft.isBelow,
                  onChanged: (value) => change(() => draft.isBelow = value ?? false),
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                  dense: true,
                  title: Text(texts.belowZero, style: context.styles.bodyMedium),
                ),
                if (isForeign)
                  RateField(
                    currency: account.currency,
                    text: draft.rate,
                    hint: texts.rateUse,
                    onChanged: (text) => change(() => draft.rate = text),
                  ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}

/// Keeps what was typed while the page around it changes.
class _NameField extends StatefulWidget {
  const _NameField({required this.text, required this.onChanged});

  final String text;
  final ValueChanged<String> onChanged;

  @override
  State<_NameField> createState() => _NameFieldState();
}

class _NameFieldState extends State<_NameField> {
  late final _name = TextEditingController(text: widget.text)..addListener(_changed);

  void _changed() {
    if (_name.text != widget.text) widget.onChanged(_name.text);
  }

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => WordField(label: Texts.of(context).nameWord, controller: _name);
}

class _CategoryChoice extends ConsumerWidget {
  const _CategoryChoice(this.item, {required this.spaceId, required this.chosen, required this.onChosen});

  final WalletCategory item;
  final String spaceId;
  final String chosen;
  final ValueChanged<String> onChosen;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final categories = ref.watch(categoriesProvider(spaceId)).value;
    final isIncome = item.kind == CategoryKind.income;
    final here = (isIncome ? categories?.income : categories?.expense) ?? const <String>[];
    final isThere = here.any((name) => name.toLowerCase() == item.name.toLowerCase());
    final about = '${rowsText(texts, item.rows)}, ${isIncome ? texts.receivedWord : texts.spentWord}';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        OptionTile<String>(
          icon: CategoryIcon(name: chosen, spaceId: spaceId),
          label: '${item.isMoved ? texts.movedAlone : item.name} ($about)',
          chosen: chosen,
          options: [
            if (!isThere && !item.isMoved) (item.name, texts.categoryNew(categoryTitle(texts, item.name))),
            for (final name in here) (name, categoryTitle(texts, name)),
          ],
          onChosen: onChosen,
        ),
        if (item.isMoved) Text(texts.movedToCheck, style: context.styles.bodySmall),
      ],
    );
  }
}
