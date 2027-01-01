import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/transactions_page.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/account_look.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/page_list.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show Account, AccountKind, SpaceKind;

/// Own accounts, what is owed, and what belongs to families.
class AccountsPage extends ConsumerWidget {
  const AccountsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final session = ref.watch(signedInProvider);
    final accounts = ref.watch(accountsProvider);
    final own = session.me.spaces.where((space) => space.kind == SpaceKind.private).firstOrNull?.id;
    bool isOwed(Account account) => account.kind == AccountKind.card || account.kind == AccountKind.loan;
    return PageList(
      title: texts.accounts,
      error: accounts.hasValue ? accounts.error : null,
      onRefresh: () => ref.refresh(accountsProvider.future),
      children: switch (accounts) {
        AsyncValue(value: []) => [
          Panel(
            child: Message(
              icon: LucideIcons.landmark,
              title: texts.startWithAccount,
              text: texts.addAccountText(session.address.origin),
            ),
          ),
        ],
        AsyncValue(:final value?) => [
          for (final (title, rows) in [
            (texts.accounts, value.where((account) => account.spaceId == own && !isOwed(account))),
            (texts.cardsAndLoans, value.where((account) => account.spaceId == own && isOwed(account))),
            (texts.otherSpaces, value.where((account) => account.spaceId != own)),
          ])
            if (rows.isNotEmpty)
              Section(
                title: title,
                children: [for (final account in rows) _AccountRow(account, isOwn: account.spaceId == own)],
              ),
        ],
        AsyncError(:final error) => [
          Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(accountsProvider)),
        ],
        _ => const [Skeleton(height: 200), Skeleton(height: 120)],
      },
    );
  }
}

class _AccountRow extends StatelessWidget {
  const _AccountRow(this.account, {required this.isOwn});

  final Account account;
  final bool isOwn;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final look = lookOf(texts, account);
    final about = [look.label, ?account.holder, if (!isOwn) spaceTitle(texts, account.spaceName)];
    return InkWell(
      onTap: () => Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) => AccountPage(accountId: account.id, name: account.name),
        ),
      ),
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
                    Text(about.join(', '), style: context.styles.bodySmall),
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

/// What is in an account, in its own currency first and then in rupees.
class Balance extends StatelessWidget {
  const Balance(this.account, {required this.style, this.alignment = CrossAxisAlignment.end, super.key});

  final Account account;
  final TextStyle style;
  final CrossAxisAlignment alignment;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: alignment,
    children: [
      Amount(account.balance, foreign: account.foreign?.plain, format: AmountFormat.total, style: style),
      if (account.foreign != null) Amount(account.balance, format: AmountFormat.total, style: context.styles.bodySmall),
    ],
  );
}

/// One account: what is in it, and its transactions.
class AccountPage extends ConsumerWidget {
  const AccountPage({required this.accountId, required this.name, super.key});

  final String accountId;
  final String name;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final account = ref.watch(accountsProvider).value?.where((account) => account.id == accountId).firstOrNull;
    return Scaffold(
      appBar: AppBar(title: BarTitle(account?.name ?? name)),
      body: SafeArea(
        top: false,
        child: TransactionList(
          accountId: accountId,
          header: account == null
              ? null
              : FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Balance(account, style: context.styles.headlineLarge!, alignment: CrossAxisAlignment.start),
                ),
        ),
      ),
    );
  }
}
