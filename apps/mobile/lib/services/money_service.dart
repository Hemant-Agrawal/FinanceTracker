import 'package:richebutler/api/api.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

/// Reads and changes money. Every rule is on the server, so this only passes on what is asked and answered.
class MoneyService {
  const MoneyService(this._api);

  final Api _api;

  /// How many rows one page has, as in the browser.
  static const pageSize = 25;

  Future<TodaySummary> today(Day today) => _api.read(() => _api.transactions.getToday(today));

  Future<List<Account>> accounts() => _api.read(_api.accounts.listAccounts);

  Future<void> addAccount(AccountInput account) => _api.read(() => _api.accounts.addAccount(account));

  /// What an account can be in, next to rupees.
  Future<List<Currency>> currencies() => _api.read(_api.accounts.listCurrencies);

  Future<void> setRate(String id, RateInput rate) => _api.call(() => _api.accounts.setAccountRate(id, rate));

  /// At the end of a day, in the currency of the account.
  Future<int> balanceOn(String id, Day day) async =>
      (await _api.read(() => _api.accounts.getAccountBalance(id, day))).balance;

  Future<void> lock(String id, LockInput lock) => _api.call(() => _api.accounts.lockAccount(id, lock));

  Future<void> unlock(String id) => _api.call(() => _api.accounts.unlockAccount(id));

  Future<void> setCash(String id, int balance) =>
      _api.call(() => _api.accounts.setCash(id, CashInput(balance: balance)));

  /// By which last digits the bank names it in its messages.
  Future<void> setEndings(String id, List<String> endings) =>
      _api.call(() => _api.accounts.setAccountEndings(id, EndingsInput(endings: endings)));

  Future<CategoryNames> categories(String spaceId) => _api.read(() => _api.spaces.listCategoryNames(spaceId));

  Future<List<Category>> categoryDetails(String spaceId) => _api.read(() => _api.spaces.listCategories(spaceId));

  Future<List<Member>> members(String spaceId) => _api.read(() => _api.spaces.listMembers(spaceId));

  Future<List<Tag>> tags() => _api.read(_api.transactions.listTags);

  /// Newest first. Pages are counted from 1.
  Future<TransactionPage> transactions({
    required int page,
    TransactionFilter filter = const TransactionFilter(),
    int pageSize = pageSize,
  }) => _api.read(
    () => _api.transactions.listTransactions(
      space: filter.spaceId,
      search: filter.search.isEmpty ? null : filter.search,
      searchCategories: filter.searchCategories.isEmpty ? null : filter.searchCategories.join(','),
      type: filter.type == EntryTypeFilter.all ? null : filter.type,
      category: filter.categories.isEmpty ? null : filter.categories.toList(),
      account: filter.accounts.isEmpty ? null : filter.accounts.toList(),
      tag: filter.tags.isEmpty ? null : filter.tags.toList(),
      only: filter.only.isEmpty ? null : filter.only.toList(),
      from: filter.period.from,
      to: filter.period.to,
      min: filter.amount.min,
      max: filter.amount.max,
      page: page,
      pageSize: pageSize,
    ),
  );

  Future<void> add(NewTransactionInput entry) => _api.read(() => _api.transactions.addTransaction(entry));

  Future<void> update(String id, TransactionInput entry) =>
      _api.call(() => _api.transactions.updateTransaction(id, entry));

  Future<void> delete(String id) => _api.call(() => _api.transactions.deleteTransaction(id));
}
