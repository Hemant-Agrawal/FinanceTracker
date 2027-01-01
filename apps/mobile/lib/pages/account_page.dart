import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/account_checks.dart';
import 'package:richebutler/pages/account_form.dart';
import 'package:richebutler/pages/asset_page.dart';
import 'package:richebutler/pages/card_bill.dart';
import 'package:richebutler/pages/entry_page.dart';
import 'package:richebutler/pages/history_page.dart';
import 'package:richebutler/pages/loan_page.dart';
import 'package:richebutler/pages/statements_page.dart';
import 'package:richebutler/pages/transactions_page.dart';
import 'package:richebutler/pages/vault_form.dart';
import 'package:richebutler/pages/vault_page.dart';
import 'package:richebutler/providers/files_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/vault_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/account_look.dart';
import 'package:richebutler/utils/currency.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, AccountHolds, AccountKind, AssetKind, ForeignAmount, StatementFile, VaultKind;

/// One account: what is in it, what can be done with it, and its transactions.
class AccountPage extends ConsumerWidget {
  const AccountPage({required this.accountId, required this.name, this.isPlain = false, super.key});

  final String accountId;
  final String name;

  /// Shows a loan or a deposit as an account with its transactions too. Otherwise it opens the page with everything
  /// about it, wherever someone comes from.
  final bool isPlain;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final account = ref.watch(accountsProvider).value?.where((account) => account.id == accountId).firstOrNull;
    final hasWealth = ref.watch(signedInProvider).me.features['investments'] ?? false;
    final holds = account?.holds;
    if (!isPlain && hasWealth && holds != null && !_isShared(holds)) {
      final isLoan = AssetKind.fromJson(holds.toJson())?.isLoan ?? false;
      return isLoan ? LoanPage(accountId, name: name) : AssetPage(accountId, name: name);
    }
    final texts = Texts.of(context);
    return Scaffold(
      appBar: AppBar(
        title: BarTitle(account?.name ?? name),
        actions: [
          if (account != null) HistoryButton(id: account.id, name: account.name),
          const SizedBox(width: 8),
        ],
      ),
      floatingActionButton: account == null || !_takesEntries(account)
          ? null
          : FloatingActionButton(
              tooltip: texts.addTo(account.name),
              onPressed: () => openForm<void>(context, EntryPage(accountId: account.id)),
              child: const Icon(LucideIcons.plus),
            ),
      body: SafeArea(
        top: false,
        child: TransactionList(accountId: accountId, header: account == null ? null : _Head(account)),
      ),
    );
  }

  /// Money put into funds or a loan is moved there from another account.
  static bool _takesEntries(Account account) =>
      account.canEdit &&
      account.kind != AccountKind.investment &&
      account.kind != AccountKind.loan &&
      account.holds != AccountHolds.split;

  /// With several funds or stocks in it, or what is split, it is only an account.
  static bool _isShared(AccountHolds holds) =>
      holds == AccountHolds.fund || holds == AccountHolds.stock || holds == AccountHolds.split;
}

class _Head extends ConsumerWidget {
  const _Head(this.account);

  final Account account;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final look = lookOf(texts, account);
    final hasMessages = ref.watch(signedInProvider).me.features['messages'] ?? false;
    final isBankOrCard = account.kind == AccountKind.bank || account.kind == AccountKind.card;
    final canCheck = (isBankOrCard || account.kind == AccountKind.other) && account.holds == null && account.canEdit;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: Sizes.gap,
      children: [
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 12,
            children: [
              Row(
                spacing: 12,
                children: [
                  IconTile(icon: look.icon, tint: look.tint),
                  Expanded(
                    child: Text(
                      [look.label, ?account.holder, spaceTitle(texts, account.spaceName)].join(', '),
                      style: context.styles.bodySmall,
                    ),
                  ),
                ],
              ),
              FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: Amount(
                  account.balance,
                  foreign: account.foreign?.plain,
                  format: AmountFormat.total,
                  style: context.styles.headlineLarge,
                ),
              ),
              if (account.foreign != null) _Worth(account),
              if (account.kind == AccountKind.card) CardBillPart(account),
            ],
          ),
        ),
        if (account.kind == AccountKind.card && account.foreign == null) CardLinks(account),
        Pills(
          children: [
            ..._vaultPills(context, ref, texts),
            if (account.kind == AccountKind.cash && account.canEdit && account.foreign == null)
              _Action(icon: LucideIcons.banknote, label: texts.countCash, form: CashForm(account)),
            if (canCheck)
              _Action(
                icon: account.lockedUntil == null ? LucideIcons.lockOpen : LucideIcons.lock,
                label: texts.checkBank,
                form: CheckForm(account),
              ),
            if (ref.watch(statementsProvider(account.id)).value?.isNotEmpty ?? false)
              FilterPill(
                icon: LucideIcons.fileText,
                label: texts.statements,
                isOn: false,
                onTap: () => openSheet(context, _Statements(account.id)),
              ),
            if (hasMessages && isBankOrCard && account.canEdit && account.foreign == null)
              _Action(icon: LucideIcons.messageSquareText, label: texts.bankMessages, form: EndingsForm(account)),
          ],
        ),
      ],
    );
  }

  List<Widget> _vaultPills(BuildContext context, WidgetRef ref, Texts texts) {
    final items = ref.watch(vaultProvider).value;
    if (!ref.watch(hasVaultProvider) || items == null) return const [];
    final isBankOrCard = account.kind == AccountKind.bank || account.kind == AccountKind.card;
    return [
      if (account.kind != AccountKind.cash && account.holds != AccountHolds.split)
        BankDetails(accountId: account.id, name: account.name),
      if (isBankOrCard) ...[
        for (final item in items)
          if (item.isMine && item.accountId == account.id && item.kind == VaultKind.card)
            FilterPill(
              icon: LucideIcons.creditCard,
              label: '${item.label} •••• ${item.ending ?? ''}',
              isOn: false,
              onTap: () => openPage(context, VaultPage(item.id, name: item.label)),
            ),
        _Action(
          icon: LucideIcons.plus,
          label: texts.addCard,
          form: VaultForm(kind: VaultKind.card, accountId: account.id),
        ),
      ],
    ];
  }
}

/// The newest statements of an account.
class _Statements extends ConsumerWidget {
  const _Statements(this.accountId);

  final String accountId;

  static const _shown = 5;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final files = ref.watch(statementsProvider(accountId)).value ?? const <StatementFile>[];
    return SafeArea(
      child: ListView(
        shrinkWrap: true,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(Sizes.side, 0, 8, 8),
            child: Row(
              children: [
                Expanded(child: Heading(texts.statements, style: context.styles.titleMedium)),
                TextButton(
                  onPressed: () => (Navigator.of(
                    context,
                  )..pop()).push(MaterialPageRoute<void>(builder: (_) => const StatementsPage())),
                  child: Text(texts.seeAll),
                ),
              ],
            ),
          ),
          for (final file in files.take(_shown)) StatementRow(file, isShort: true, key: ValueKey(file.id)),
        ],
      ),
    );
  }
}

/// One thing to do with an account. Opens a form.
class _Action extends StatelessWidget {
  const _Action({required this.icon, required this.label, required this.form});

  final IconData icon;
  final String label;
  final Widget form;

  @override
  Widget build(BuildContext context) =>
      FilterPill(icon: icon, label: label, isOn: false, onTap: () => openForm<void>(context, form));
}

/// The numbers someone needs for a transfer or a call to the bank, or the way to save them. Nothing where that is off.
class BankDetails extends ConsumerWidget {
  const BankDetails({required this.accountId, required this.name, this.isRow = false, super.key});

  final String accountId;
  final String name;

  /// As wide as the page, instead of a pill next to others.
  final bool isRow;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final items = ref.watch(vaultProvider).value;
    if (!ref.watch(hasVaultProvider) || items == null) return const SizedBox.shrink();
    final saved = items
        .where((item) => item.isMine && item.accountId == accountId && item.kind == VaultKind.account)
        .firstOrNull;
    final label = Texts.of(context).bankDetails;
    void open() => saved == null
        ? openForm<void>(context, VaultForm(kind: VaultKind.account, accountId: accountId, accountName: name))
        : openPage(context, VaultPage(saved.id, name: saved.label));
    return isRow
        ? LinkPanel(icon: LucideIcons.landmark, label: label, onTap: open)
        : FilterPill(icon: LucideIcons.landmark, label: label, isOn: false, onTap: open);
  }
}

/// What a balance in another currency is worth today, and by which rate.
class _Worth extends StatelessWidget {
  const _Worth(this.account);

  final Account account;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final foreign = account.foreign!;
    var unit = 1;
    for (var left = foreign.decimals; left > 0; left--) {
      unit *= 10;
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        AmountText(
          (show) => texts.worthRate(
            show(account.balance),
            Amount.textOf(
              0,
              foreign: ForeignAmount(currency: foreign.currency, decimals: foreign.decimals, amount: unit),
            ),
            '${symbolOf(rupee)}${typedExchangeRate(foreign.rate)}',
            foreign.byHand ? texts.rateTyped : texts.rateDaily,
            dayText(texts, foreign.rateDate),
          ),
          style: context.styles.bodyMedium!.copyWith(color: context.colors.muted),
        ),
        if (account.canEdit)
          TextButton(onPressed: () => openForm<void>(context, RateForm(account)), child: Text(texts.changeRate)),
      ],
    );
  }
}
