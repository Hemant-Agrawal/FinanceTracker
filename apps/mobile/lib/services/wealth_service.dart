import 'package:flutter/foundation.dart' show immutable;
import 'package:richebutler/api/api.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

/// What a line over time is about: a space, all investments, one account, or one fund or stock.
typedef WorthQuery = ({String? spaceId, bool isInvested, String? accountId, String? holdingId});

/// What selling is asked about. Nobody knows what someone earns, so the rate of tax is theirs to say.
typedef TaxQuery = ({String holdingId, TaxKind kind, int incomeRate, int used, int? amount});

/// What paying extra is asked about.
@immutable
class ExtraPayment {
  const ExtraPayment({
    required this.loanId,
    required this.once,
    this.afterMonths = 0,
    this.monthly = 0,
    this.keep = PrepaymentKeep.emi,
    this.feeRate = 0,
  });

  final String loanId;
  final int once;
  final int afterMonths;
  final int monthly;
  final PrepaymentKeep keep;

  /// In hundredths of a percent.
  final int feeRate;

  Object get _key => (loanId, once, afterMonths, monthly, keep, feeRate);

  @override
  bool operator ==(Object other) => other is ExtraPayment && other._key == _key;

  @override
  int get hashCode => _key.hashCode;
}

/// Reads and changes what is owned and owed.
class WealthService {
  const WealthService(this._api);

  final Api _api;

  /// Of one space, or of all of them when empty.
  Future<NetWorth> netWorth(String? spaceId) => _api.read(() => _api.wealth.getNetWorth(space: spaceId));

  Future<List<NetWorthPoint>> history(WorthQuery query, ChartRange range, Day today) => _api.read(
    () => _api.wealth.getNetWorthHistory(
      today,
      space: query.spaceId,
      of_: query.isInvested ? WorthOf.investments : null,
      account: query.accountId,
      holding: query.holdingId,
      range: range,
    ),
  );

  /// Everything with a value that is typed in, loans too.
  Future<List<Asset>> assets() => _api.read(_api.wealth.listAssets);

  /// Answers with the id of its account.
  Future<String> addAsset(AssetInput asset) async => (await _api.read(() => _api.wealth.addAsset(asset))).accountId;

  Future<void> updateAsset(String id, AssetDetailsInput details) =>
      _api.call(() => _api.wealth.updateAsset(id, details));

  Future<void> removeAsset(String id) => _api.call(() => _api.wealth.removeAsset(id));

  Future<List<AssetValue>> assetValues(String id) => _api.read(() => _api.wealth.listAssetValues(id));

  Future<void> setAssetValue(String id, AssetValueInput value) => _api.call(() => _api.wealth.setAssetValue(id, value));

  Future<void> removeAssetValue(String id, Day day) => _api.call(() => _api.wealth.removeAssetValue(id, day));

  Future<void> closeAsset(String id, CloseInput close) => _api.call(() => _api.wealth.closeAsset(id, close));

  Future<void> reopenAsset(String id) => _api.call(() => _api.wealth.reopenAsset(id));

  /// Of one space, or of all of them when empty.
  Future<Portfolio> portfolio(String? spaceId) => _api.read(() => _api.wealth.getPortfolio(space: spaceId));

  Future<List<HoldingEntry>> holdingEntries(String id) => _api.read(() => _api.wealth.listHoldingEntries(id));

  Future<TaxEstimate> tax(TaxQuery query) => _api.read(
    () => _api.wealth.getHoldingTax(
      query.holdingId,
      Day.today(),
      kind: query.kind,
      incomeRate: query.incomeRate,
      used: query.used,
      amount: query.amount,
    ),
  );

  Future<void> addTrade(HandTarget target, HandEntryInput entry) =>
      _api.call(() => _api.wealth.addHoldingEntry(HandInput(target: target, entry: entry)));

  Future<void> removeTrade(String holdingId, String entryId) =>
      _api.call(() => _api.wealth.removeHoldingEntry(holdingId, entryId));

  Future<void> setPrices(PricesInput prices) => _api.call(() => _api.wealth.setPrices(prices));

  /// Of one space, or of all of them when empty.
  Future<LoansPage> loans(String? spaceId) => _api.read(() => _api.wealth.listLoans(Day.today(), space: spaceId));

  Future<List<LoanStep>> loanSteps(String id) => _api.read(() => _api.wealth.listLoanSteps(id, Day.today()));

  Future<List<LoanPayment>> loanPayments(String id) => _api.read(() => _api.wealth.listLoanPayments(id));

  Future<PrepaymentAnswer> checkPrepayment(ExtraPayment extra) => _api.read(
    () => _api.wealth.checkPrepayment(
      extra.loanId,
      PrepaymentInput(
        today: Day.today(),
        once: extra.once,
        afterMonths: extra.afterMonths,
        monthly: extra.monthly,
        keep: extra.keep,
        feeRate: extra.feeRate,
      ),
    ),
  );

  /// Says that a transaction paid a loan. Without a kind, that is taken back.
  Future<void> setLoanPayment(String transactionId, String loanId, LoanPaymentKind? kind) =>
      _api.call(() => _api.transactions.setLoanPayment(transactionId, LoanPaymentInput(loanId: loanId, kind: kind)));
}
