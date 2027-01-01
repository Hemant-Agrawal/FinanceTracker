import 'package:richebutler/utils/currency.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler_api/api.dart';

/// Where the rows of one account of a Wallet file go.
enum WalletTarget { create, existing, skip }

enum WalletProblem { name, balance, rate }

/// One choice cannot be sent like this.
class WalletMistake implements Exception {
  const WalletMistake(this.problem, this.account);

  final WalletProblem problem;
  final WalletAccount account;
}

/// What is chosen for one account of a Wallet file, as it stands in the fields. The same as in wallet-import.tsx.
class WalletDraft {
  WalletDraft(this.account, List<WalletAccount> all)
    : target = account.suggestion == null ? WalletTarget.create : WalletTarget.existing,
      accountId = account.suggestion,
      kind = _card.hasMatch(account.name)
          ? NewWalletKind.card
          : _cash.hasMatch(account.name)
          ? NewWalletKind.cash
          : NewWalletKind.bank,
      name = all.any((other) => !identical(other, account) && other.name == account.name)
          ? '${account.name} ${account.currency}'
          : account.name,
      balance = typedMoney(account.total.abs(), currency: account.currency, decimals: account.decimals),
      rate = account.rate == null ? '' : typedExchangeRate(account.rate!) {
    // A card shows what is owed, as a plain number.
    isBelow = kind == NewWalletKind.card ? account.total > 0 : account.total < 0;
  }

  static final _card = RegExp('card|credit|visa|master|amex|rupay', caseSensitive: false);
  static final _cash = RegExp('cash|wallet|purse', caseSensitive: false);

  final WalletAccount account;
  WalletTarget target;
  String? accountId;
  NewWalletKind kind;
  String name;
  String balance;
  late bool isBelow;
  String rate;

  /// What is in an account and what is owed on a card are written the other way round.
  void become(NewWalletKind next) {
    final isFlipped = (next == NewWalletKind.card) != (kind == NewWalletKind.card);
    kind = next;
    if (isFlipped && (parseMoney(balance, decimals: account.decimals) ?? 0) != 0) isBelow = !isBelow;
  }

  WalletAccountInput toInput() => WalletAccountInput(
    key: account.key,
    to: switch (target) {
      WalletTarget.skip => null,
      WalletTarget.existing => WalletTargetInput(accountId: accountId),
      WalletTarget.create => WalletTargetInput(create: _create()),
    },
  );

  NewWalletAccountInput _create() {
    Never wrong(WalletProblem problem) => throw WalletMistake(problem, account);
    if (name.trim().isEmpty) wrong(WalletProblem.name);
    final typed = balance.trim().isEmpty ? '0' : balance;
    final amount = parseMoney(typed, decimals: account.decimals) ?? wrong(WalletProblem.balance);
    final isMinus = isBelow != (kind == NewWalletKind.card);
    return NewWalletAccountInput(
      name: name.trim(),
      kind: kind,
      balance: isMinus ? -amount : amount,
      rate: account.currency == rupee ? null : parseExchangeRate(rate) ?? wrong(WalletProblem.rate),
    );
  }
}
