import 'package:flutter/foundation.dart' show immutable;
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler_api/api.dart';

/// What is missing before an entry can be sent. The server checks everything again.
enum EntryProblem { amount, description, category, secondAccount, arrived, worth }

class InvalidEntry implements Exception {
  const InvalidEntry(this.problem);

  final EntryProblem problem;
}

/// What is typed into the form so far, and what it means for the accounts there are. It works the same as the forms in
/// the browser, add-sheet.tsx and entry-dialog.tsx.
@immutable
class EntryDraft {
  const EntryDraft({
    required this.type,
    required this.day,
    this.row,
    this.fromId,
    this.toId,
    this.category,
    this.amount = '',
    this.description = '',
    this.arrived = '',
    this.worth = '',
  });

  factory EntryDraft.of(Transaction row) => EntryDraft(
    row: row,
    type: row.entryType!,
    day: Day(row.date),
    fromId: row.type == TransactionType.income ? null : row.accountId,
    toId: switch (row.type) {
      TransactionType.income => row.accountId,
      TransactionType.transfer => row.targetId,
      _ => null,
    },
    category: row.type == TransactionType.transfer ? null : row.category,
    amount: typedMoney(
      row.foreign?.amount ?? row.amount,
      currency: row.foreign?.currency ?? rupee,
      decimals: row.foreign?.decimals ?? 2,
    ),
    description: row.description,
    arrived: row.type == TransactionType.transfer && (row.foreign ?? row.received) != null
        ? typedMoney(
            row.received?.amount ?? row.amount,
            currency: row.received?.currency ?? rupee,
            decimals: row.received?.decimals ?? 2,
          )
        : '',
  );

  /// The transaction that is changed. Empty for a new one.
  final Transaction? row;
  final EntryType type;
  final Day day;

  /// Where money left and arrived. Kept apart, so changing the kind does not mix them up.
  final String? fromId;
  final String? toId;
  final String? category;
  final String amount;
  final String description;

  /// What reached an account in another currency.
  final String arrived;

  /// What foreign money was worth in rupees, when someone knows it.
  final String worth;

  EntryDraft copyWith({
    EntryType? type,
    Day? day,
    String? fromId,
    String? toId,
    String? Function()? category,
    String? amount,
    String? description,
    String? arrived,
    String? worth,
  }) => EntryDraft(
    row: row,
    type: type ?? this.type,
    day: day ?? this.day,
    fromId: fromId ?? this.fromId,
    toId: toId ?? this.toId,
    category: category == null ? this.category : category(),
    amount: amount ?? this.amount,
    description: description ?? this.description,
    arrived: arrived ?? this.arrived,
    worth: worth ?? this.worth,
  );

  /// The date, amount and account came from a statement, and stay as they are.
  bool get isFromBank => row?.bankText != null;

  /// A payment for several categories. The division can only be changed in the browser, and is sent along unchanged.
  bool get isDivided => row?.parts?.isNotEmpty ?? false;

  bool get isMove => type == EntryType.transfer;

  /// The accounts that fit this entry.
  EntryAccounts among(List<Account> accounts) => EntryAccounts._(this, accounts);
}

/// The two sides of a draft, found among the accounts of a person.
class EntryAccounts {
  factory EntryAccounts._(EntryDraft draft, List<Account> all) {
    final row = draft.row;
    bool fits(Account account) {
      if (!account.canEdit) return false;
      if (row != null) return account.spaceId == row.spaceId;
      // Money put into funds or a loan is moved there, not spent from there.
      return draft.isMove ||
          (account.kind != AccountKind.investment &&
              account.kind != AccountKind.loan &&
              account.holds != AccountHolds.split);
    }

    final usable = all.where(fits).toList();
    Account? find(String? id) => usable.where((account) => account.id == id).firstOrNull;
    final mainId = switch (draft.type) {
      EntryType.income => draft.toId ?? draft.fromId,
      EntryType.expense => draft.fromId ?? draft.toId,
      _ => draft.fromId,
    };
    final main = find(mainId) ?? usable.where((account) => !draft.isMove || account.id != draft.toId).firstOrNull;
    final receivers = [
      // Within the same space first, because that is what people do most.
      ...usable.where((account) => account.id != main?.id && account.spaceId == main?.spaceId),
      ...usable.where((account) => account.id != main?.id && account.spaceId != main?.spaceId),
    ];
    return EntryAccounts._found(
      draft: draft,
      usable: usable,
      main: main,
      receivers: receivers,
      receiver: !draft.isMove
          ? null
          : receivers.where((account) => account.id == draft.toId).firstOrNull ?? receivers.firstOrNull,
    );
  }

  const EntryAccounts._found({
    required this.draft,
    required this.usable,
    required this.main,
    required this.receivers,
    required this.receiver,
  });

  final EntryDraft draft;
  final List<Account> usable;

  /// Where money left, or arrived for income.
  final Account? main;
  final List<Account> receivers;

  /// Where moved money arrives.
  final Account? receiver;

  String get currency => main?.foreign?.currency ?? rupee;
  int get decimals => main?.foreign?.decimals ?? 2;
  String get arrivedCurrency => receiver?.foreign?.currency ?? rupee;
  int get arrivedDecimals => receiver?.foreign?.decimals ?? 2;

  /// Between two currencies, both amounts are needed.
  bool get needsArrived => receiver != null && arrivedCurrency != currency;

  /// A move into rupees already says what it was worth.
  bool get asksWorth => currency != rupee && !(needsArrived && arrivedCurrency == rupee);

  /// Goes to people who see another space.
  bool get crossesSpaces => receiver != null && receiver!.spaceId != main?.spaceId;

  /// The bank's own account cannot be swapped, but the other side of moved money can.
  bool get isMainFixed => draft.isFromBank && !(draft.isMove && draft.row!.type != TransactionType.expense);
  bool get isReceiverFixed => draft.isFromBank && draft.row!.type == TransactionType.income;

  /// Moved by hand to or from a splitting group once. A group is no account, so there is none to choose.
  static bool isWithGroup(Transaction row, List<Account> accounts) =>
      row.type == TransactionType.transfer &&
      [row.accountId, row.targetId].any((id) => accounts.every((account) => account.id != id));

  /// The amounts of the entry, read from what was typed.
  ({Minor amount, Minor? arrived, Minor? worth}) _read() {
    final amount = parseMoney(draft.amount, decimals: decimals) ?? 0;
    if (amount <= 0) throw const InvalidEntry(EntryProblem.amount);
    if (draft.description.trim().isEmpty) throw const InvalidEntry(EntryProblem.description);
    if (draft.isMove && receiver == null) throw const InvalidEntry(EntryProblem.secondAccount);
    if (!draft.isMove && !draft.isDivided && draft.category == null) {
      throw const InvalidEntry(EntryProblem.category);
    }
    final arrived = needsArrived ? parseMoney(draft.arrived, decimals: arrivedDecimals) ?? 0 : null;
    if (arrived != null && arrived <= 0) throw const InvalidEntry(EntryProblem.arrived);
    final typesWorth = asksWorth && draft.worth.trim().isNotEmpty;
    final worth = typesWorth ? parseMoney(draft.worth) ?? 0 : null;
    if (worth != null && worth <= 0) throw const InvalidEntry(EntryProblem.worth);
    return (amount: amount, arrived: arrived, worth: worth ?? (asksWorth ? _oldWorth(amount) : null));
  }

  /// Changing only the name or category must not change what foreign money was worth on that day.
  Minor? _oldWorth(Minor amount) {
    final row = draft.row;
    final foreign = row?.foreign;
    if (row == null || foreign == null) return null;
    final isSame = main?.id == row.accountId && amount == foreign.amount.abs() && draft.day == row.date;
    return isSame ? row.amount.abs() : null;
  }

  NewTransactionInput toNew(String id) {
    final (:amount, :arrived, :worth) = _read();
    return NewTransactionInput(
      id: id,
      type: draft.type,
      accountId: main!.id,
      toAccountId: receiver?.id,
      category: draft.isMove ? null : draft.category,
      amount: amount,
      toAmount: arrived,
      worth: worth,
      date: draft.day,
      description: draft.description.trim(),
    );
  }

  /// Everything is sent, because what is left out is taken away. Only tags stay when they are not named.
  TransactionInput toChanged() {
    final (:amount, :arrived, :worth) = _read();
    final kind = draft.row!.loanPayment?.kind;
    return TransactionInput(
      type: draft.type,
      accountId: main!.id,
      toAccountId: receiver?.id,
      category: draft.isMove || draft.isDivided ? null : draft.category,
      parts: [
        if (draft.isDivided)
          for (final part in draft.row!.parts!) EntryPartInput(category: part.category, amount: part.amount),
      ],
      amount: amount,
      toAmount: arrived,
      worth: worth,
      date: draft.day,
      description: draft.description.trim(),
      loanPayment: receiver?.kind == AccountKind.loan && kind != LoanPaymentKind.unknownDefaultOpenApi ? kind : null,
    );
  }
}
