import 'package:flutter_test/flutter_test.dart';
import 'package:richebutler/services/entry_draft.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart' hide Category;

import '../fake_server.dart';

void main() {
  final accounts = FakeServer().accounts.map((json) => Account.fromJson(json)!).toList();
  Account other(String id, String kind, {String spaceId = FakeServer.space}) =>
      Account.fromJson({...FakeServer.account(id, id, kind, 0), 'spaceId': spaceId})!;
  Transaction row(int amount, {String type = 'expense', String target = 'c', Map<String, Object?> more = const {}}) =>
      Transaction.fromJson(FakeServer.entry('t', 'Blinkit', amount, type: type, targetId: target, more: more))!;
  Matcher misses(EntryProblem problem) =>
      throwsA(isA<InvalidEntry>().having((invalid) => invalid.problem, 'problem', problem));

  const draft = EntryDraft(type: EntryType.expense, day: Day('2026-12-30'));

  test('says what is missing, one after the other', () {
    expect(() => draft.among(accounts).toNew('i'), misses(EntryProblem.amount));
    final amount = draft.copyWith(amount: '450.50');
    expect(() => amount.among(accounts).toNew('i'), misses(EntryProblem.description));
    final named = amount.copyWith(description: ' Blinkit ');
    expect(() => named.among(accounts).toNew('i'), misses(EntryProblem.category));
    final entry = named.copyWith(category: () => 'Groceries').among(accounts).toNew('i');
    expect(
      (entry.amount, entry.description, entry.accountId, entry.date),
      (45050, 'Blinkit', FakeServer.bank, '2026-12-30'),
    );
  });

  test('offers investments and loans only for moved money', () {
    final daily = accounts.where((account) => account.holds == null).toList();
    final all = [other('funds', 'investment'), other('loan', 'loan'), ...daily];
    expect(draft.among(all).usable, hasLength(daily.length));
    expect(draft.copyWith(type: EntryType.transfer).among(all).usable, hasLength(all.length));
  });

  test('asks for both amounts between two currencies', () {
    final move = draft.copyWith(
      type: EntryType.transfer,
      fromId: FakeServer.dollars,
      toId: FakeServer.bank,
      amount: '100',
      description: 'Back home',
    );
    final sides = move.among(accounts);
    expect((sides.currency, sides.needsArrived, sides.asksWorth), ('USD', true, false));
    expect(sides.toNew.bind('i'), misses(EntryProblem.arrived));
    final entry = move.copyWith(arrived: '9,290').among(accounts).toNew('i');
    expect((entry.amount, entry.toAmount, entry.toAccountId, entry.category), (10000, 929000, FakeServer.bank, null));
  });

  test('keeps what foreign money was worth, until the money itself changes', () {
    final foreign = row(
      -92900,
      more: {
        'accountId': FakeServer.dollars,
        'foreign': {'currency': 'USD', 'decimals': 2, 'amount': -1000},
      },
    );
    final old = EntryDraft.of(foreign);
    expect(old.amount, '10');
    expect(old.copyWith(description: 'Coffee').among(accounts).toChanged().worth, 92900);
    expect(old.copyWith(amount: '11').among(accounts).toChanged().worth, isNull);
    expect(old.copyWith(amount: '11', worth: '1,000').among(accounts).toChanged().worth, 100000);
  });

  test('sends the division of a payment along unchanged', () {
    final divided = row(
      -30000,
      more: {
        'parts': [
          {'category': 'Groceries', 'amount': 20000},
          {'category': 'Travel', 'amount': 10000},
        ],
      },
    );
    final entry = EntryDraft.of(divided).copyWith(description: 'Trip').among(accounts).toChanged();
    expect(entry.category, isNull);
    expect(entry.parts.map((part) => (part.category, part.amount)), [('Groceries', 20000), ('Travel', 10000)]);
  });

  test('swaps the sides when income turns into moved money', () {
    final income = EntryDraft.of(row(50000, type: 'income', more: {'bankText': 'NEFT', 'category': 'Salary'}));
    final moved = income.copyWith(type: EntryType.transfer).among(accounts);
    // The bank said that it arrived here, so only the other side can be chosen.
    expect((moved.receiver?.id, moved.isReceiverFixed, moved.isMainFixed), (FakeServer.bank, true, false));
    expect(moved.main?.id, FakeServer.card);
  });

  test('stays in its space when it is changed', () {
    final all = [...accounts, other('family', 'bank', spaceId: 'family')];
    final move = EntryDraft.of(row(500, type: 'transfer', target: FakeServer.card)).among(all);
    expect(move.receivers.map((account) => account.id), isNot(contains('family')));
    final fresh = draft.copyWith(type: EntryType.transfer, toId: 'family').among(all);
    expect(fresh.crossesSpaces, isTrue);
  });

  test('knows money that was moved to a group by hand', () {
    expect(EntryAccounts.isWithGroup(row(1, type: 'transfer', target: 'group'), accounts), isTrue);
    expect(EntryAccounts.isWithGroup(row(1, type: 'transfer', target: FakeServer.card), accounts), isFalse);
  });
}

extension on NewTransactionInput Function(String id) {
  void Function() bind(String id) =>
      () => this(id);
}
