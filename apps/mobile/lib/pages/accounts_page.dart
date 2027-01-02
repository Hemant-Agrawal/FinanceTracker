import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/account_form.dart';
import 'package:richebutler/pages/account_page.dart';
import 'package:richebutler/pages/card_bill.dart';
import 'package:richebutler/pages/cards_page.dart';
import 'package:richebutler/pages/investments_page.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/rewards_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/vault_provider.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/account_look.dart';
import 'package:richebutler/utils/bill_look.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/vault_look.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/balance.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/page_list.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Account, AccountHolds, AccountKind, SpaceKind, VaultItem, VaultKind;

/// What is owed to a bank: cards first, then loans.
bool _isOwed(Account account) => account.kind == AccountKind.card || account.kind == AccountKind.loan;

int _sum(Iterable<Account> accounts) => accounts.fold(0, (sum, account) => sum + account.balance);

/// How many saved cards without an account of their own show here. The rest is one tap away.
const _savedShown = 4;

/// Own accounts, what is owed, and what belongs to families.
class AccountsPage extends ConsumerWidget {
  const AccountsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final accounts = ref.watch(accountsProvider);
    return PageList(
      title: texts.accounts,
      error: accounts.hasValue ? accounts.error : null,
      onRefresh: () {
        ref
          ..invalidate(vaultProvider)
          ..invalidate(billsProvider)
          ..invalidate(rewardsProvider);
        return ref.refresh(accountsProvider.future);
      },
      children: switch (accounts) {
        AsyncValue(:final value?) => _sections(context, ref, value),
        AsyncError(:final error) => [
          Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(accountsProvider)),
        ],
        _ => const [Skeleton(height: 120), Skeleton(height: 200), Skeleton(height: 120)],
      },
    );
  }

  List<Widget> _sections(BuildContext context, WidgetRef ref, List<Account> all) {
    final texts = Texts.of(context);
    final me = ref.watch(signedInProvider).me;
    final own = me.spaces.where((space) => space.kind == SpaceKind.private).firstOrNull?.id;
    final mine = all.where((account) => account.spaceId == own);
    final owed = mine.where(_isOwed).toList()
      ..sort((a, b) => (a.kind == AccountKind.loan ? 1 : 0) - (b.kind == AccountKind.loan ? 1 : 0));
    // Investments have pages of their own under Wealth, so here they are a single row.
    final others = mine.where((account) => account.kind == AccountKind.investment).toList();
    final everyday = mine.where((account) => !_isOwed(account) && account.kind != AccountKind.investment).toList();
    final elsewhere = all.where((account) => account.spaceId != own).toList()
      ..sort((a, b) {
        final bySpace = a.spaceName.compareTo(b.spaceName);
        return bySpace != 0 ? bySpace : (_isOwed(a) ? 1 : 0) - (_isOwed(b) ? 1 : 0);
      });
    final hasVault = ref.watch(hasVaultProvider);
    final hasCards = hasVault || (ref.watch(rewardsProvider).value?.any((card) => card.plan != null) ?? false);
    final cards = (ref.watch(vaultProvider).value ?? const []).where((item) => item.kind == VaultKind.card);
    final loose = cards.where((card) => card.isMine && owed.every((account) => account.id != card.accountId));
    final shared = cards.where((card) => !card.isMine).toList();
    String? endingOf(Account account) => cards.where((card) => card.accountId == account.id).firstOrNull?.ending;
    return [
      _Overall(all, canAdd: editableSpaces(ref).isNotEmpty),
      // Everyone has an empty wallet from the start.
      if (all.every((account) => account.kind == AccountKind.cash && account.balance == 0))
        Panel(child: StartWithAccount(title: texts.whereMoney)),
      if (everyday.isNotEmpty || others.isNotEmpty)
        Section(
          title: texts.accounts,
          action: _Total(_sum(everyday) + _sum(others)),
          children: [for (final account in everyday) _AccountRow(account), if (others.isNotEmpty) _OthersRow(others)],
        ),
      if (hasVault || owed.isNotEmpty)
        Section(
          title: texts.cardsAndLoans,
          action: hasCards
              ? TextButton(onPressed: () => openPage(context, const CardsPage()), child: Text(texts.allCards))
              : _Total(_sum(owed)),
          children: [
            if (owed.isEmpty && loose.isEmpty)
              Padding(
                padding: const EdgeInsets.all(Sizes.side),
                child: Text(texts.noCardYet, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted)),
              ),
            for (final account in owed) _AccountRow(account, ending: endingOf(account)),
            for (final card in loose.take(_savedShown)) _SavedCardRow(card),
          ],
        ),
      if (elsewhere.isNotEmpty || shared.isNotEmpty)
        Section(
          title: texts.otherSpaces,
          action: _Total(_sum(elsewhere)),
          children: [
            for (final account in elsewhere) _AccountRow(account, isOwn: false),
            for (final card in shared) _SavedCardRow(card),
          ],
        ),
    ];
  }
}

class _Total extends StatelessWidget {
  const _Total(this.value);

  final int value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(right: 8, bottom: 4),
    child: Amount(value, format: AmountFormat.total, style: context.styles.titleSmall),
  );
}

/// Everything together, and the way to add more.
class _Overall extends StatelessWidget {
  const _Overall(this.accounts, {required this.canAdd});

  final List<Account> accounts;
  final bool canAdd;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final total = _sum(accounts);
    final owed = _sum(accounts.where((account) => account.balance < 0));
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 8,
        children: [
          Text(texts.inAllAccounts, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted)),
          HeroAmount(total),
          if (owed < 0)
            AmountText((show) => texts.haveAndOwe(show(total - owed), show(-owed)), style: context.styles.bodySmall),
          if (canAdd)
            FilledButton.icon(
              onPressed: () => openForm<void>(context, const AccountForm()),
              icon: const Icon(LucideIcons.plus, size: 18),
              label: Text(texts.addAccount),
            ),
        ],
      ),
    );
  }
}

class _AccountRow extends ConsumerWidget {
  const _AccountRow(this.account, {this.isOwn = true, this.ending});

  final Account account;
  final bool isOwn;

  /// Last digits of its saved card.
  final String? ending;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final look = lookOf(texts, account);
    final isHidden = ref.watch(lookProvider.select((look) => look.hidesAmounts));
    final emi = account.kind != AccountKind.loan
        ? null
        : ref.watch(assetsProvider).value?.where((asset) => asset.accountId == account.id).firstOrNull?.monthly;
    final about = [
      [look.label, ?account.holder, if (!isOwn) spaceTitle(texts, account.spaceName)].join(', '),
      if (ending != null) ' •••• $ending',
      if (emi != null) texts.emiNote(isHidden ? '₹••••' : Amount.textOf(emi)),
    ];
    final due = account.kind == AccountKind.card ? ref.watch(cardDuesProvider)[account.id] : null;
    return InkWell(
      onTap: () => openPage(context, AccountPage(accountId: account.id, name: account.name)),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
        child: Row(
          children: [
            IconTile(icon: look.icon, tint: look.tint),
            const SizedBox(width: 12),
            Expanded(
              child: WithEnd(
                end: Balance(
                  account,
                  style: context.styles.titleSmall!,
                  alignment: context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(account.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.styles.titleSmall),
                    Text(about.join(), style: context.styles.bodySmall),
                    if (due != null) Text(dueText(texts, due), style: dueStyle(context, due)),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// A saved card that is no account here, such as a debit card, or one that someone shares.
class _SavedCardRow extends StatelessWidget {
  const _SavedCardRow(this.item);

  final VaultItem item;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: Sizes.side),
      horizontalTitleGap: 12,
      leading: const IconTile(icon: LucideIcons.creditCard, tint: 0),
      title: Text(item.label, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.styles.titleSmall),
      subtitle: Text(
        item.isMine ? cardTypeLabel(texts, item.cardType) : texts.sharesWithYou(item.ownerName),
        style: context.styles.bodySmall,
      ),
      trailing: item.ending == null ? null : Text('•••• ${item.ending}', style: context.styles.bodySmall),
      onTap: () => openPage(context, const CardsPage()),
    );
  }
}

/// What someone has of one kind of investment, worked out from the Investments page. It opens there.
class _KindRow extends StatelessWidget {
  const _KindRow(this.holds, this.accounts);

  final AccountHolds holds;
  final List<Account> accounts;

  @override
  Widget build(BuildContext context) {
    final look = lookOfKind(Texts.of(context), AccountKind.investment, holds);
    return InkWell(
      onTap: () => openPage(context, InvestmentsPage(startWith: holds)),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
        child: Row(
          spacing: 12,
          children: [
            IconTile(icon: look.icon, tint: look.tint),
            Expanded(
              child: WithEnd(
                end: Amount(_sum(accounts), format: AmountFormat.total, style: context.styles.titleSmall),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(look.label, style: context.styles.titleSmall),
                    Text(
                      accounts.map((account) => account.name).join(', '),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.styles.bodySmall,
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Everything that is not for daily use, as one row that opens to show each kind. Only what has a plain balance,
/// without funds, stocks or details, still shows by itself.
class _OthersRow extends ConsumerStatefulWidget {
  const _OthersRow(this.accounts);

  final List<Account> accounts;

  @override
  ConsumerState<_OthersRow> createState() => _OthersRowState();
}

class _OthersRowState extends ConsumerState<_OthersRow> {
  bool _isOpen = false;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final hasPage = ref.watch(signedInProvider).me.features['investments'] ?? false;
    final plain = <Account>[];
    final kinds = <AccountHolds, List<Account>>{};
    for (final account in widget.accounts) {
      final holds = hasPage ? account.holds : null;
      if (holds == null) {
        plain.add(account);
      } else if (account.balance != 0) {
        // What was sold or closed is worth nothing any more. It stays on the Investments page.
        (kinds[holds] ??= []).add(account);
      }
    }
    final held = kinds.entries.toList()..sort((a, b) => _sum(b.value).compareTo(_sum(a.value)));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Semantics(
          expanded: _isOpen,
          child: InkWell(
            onTap: () => setState(() => _isOpen = !_isOpen),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
              child: Row(
                children: [
                  const IconTile(icon: LucideIcons.trendingUp, tint: 3),
                  const SizedBox(width: 12),
                  Expanded(
                    child: WithEnd(
                      end: Amount(_sum(widget.accounts), format: AmountFormat.total, style: context.styles.titleSmall),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(texts.othersRow, style: context.styles.titleSmall),
                          Text(texts.othersText, style: context.styles.bodySmall),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 4),
                  Icon(
                    _isOpen ? LucideIcons.chevronUp : LucideIcons.chevronDown,
                    size: 16,
                    color: context.colors.muted,
                  ),
                ],
              ),
            ),
          ),
        ),
        if (_isOpen) ...[
          for (final MapEntry(key: holds, value: accounts) in held) ...[const Divider(), _KindRow(holds, accounts)],
          for (final account in plain) ...[const Divider(), _AccountRow(account)],
        ],
      ],
    );
  }
}
