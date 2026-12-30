import 'package:richebutler/api/api.dart';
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

  Future<CategoryNames> categories(String spaceId) => _api.read(() => _api.spaces.listCategoryNames(spaceId));

  Future<List<Category>> categoryDetails(String spaceId) => _api.read(() => _api.spaces.listCategories(spaceId));

  /// Newest first. Pages are counted from 1.
  Future<TransactionPage> transactions({required int page, String? accountId, int pageSize = pageSize}) => _api.read(
    () => _api.transactions.listTransactions(
      account: accountId == null ? null : [accountId],
      page: page,
      pageSize: pageSize,
    ),
  );

  Future<void> add(NewTransactionInput entry) => _api.read(() => _api.transactions.addTransaction(entry));

  Future<void> update(String id, TransactionInput entry) =>
      _api.call(() => _api.transactions.updateTransaction(id, entry));

  Future<void> delete(String id) => _api.call(() => _api.transactions.deleteTransaction(id));
}
