import 'package:richebutler/api/api.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

/// Reports, the own dashboards, and what is worth asking the bank about.
class InsightsService {
  const InsightsService(this._api);

  final Api _api;

  /// The month or year a day is in. Without a space, for all of them.
  Future<SpendingReport> report(ReportPeriod period, Day day, {String? spaceId}) =>
      _api.read(() => _api.insights.getReport(day, Day.today(), space: spaceId ?? 'all', period: period));

  Future<List<DashboardName>> dashboards() => _api.read(_api.insights.listDashboards);

  Future<Dashboard> dashboard(String id) => _api.read(() => _api.insights.getDashboard(id));

  Future<String> addDashboard(DashboardInput dashboard) async =>
      (await _api.read(() => _api.insights.addDashboard(dashboard))).id;

  /// Returns the new version, which the next save has to name.
  Future<int> saveDashboard(Dashboard dashboard, int version) async {
    final saved = await _api.read(
      () => _api.insights.saveDashboard(
        dashboard.id,
        SavedDashboardInput(
          name: dashboard.name,
          period: dashboard.period,
          spaceId: dashboard.spaceId,
          width: dashboard.width,
          spacing: dashboard.spacing,
          cards: [for (final card in dashboard.cards) cardInput(card)],
          version: version,
        ),
      ),
    );
    return saved.version;
  }

  Future<void> removeDashboard(String id) => _api.call(() => _api.insights.removeDashboard(id));

  Future<CardData> card(CardQuestionInput question) => _api.read(() => _api.insights.getCardData(question));

  Future<BankCheck> bankCheck() => _api.read(() => _api.insights.getBankCheck(Day.today()));

  Future<void> setDone(BankFinding finding, {required bool isDone}) => _api.call(
    () => _api.insights.setFindingDone(FindingInput(spaceId: finding.spaceId, key: finding.key, done: isDone)),
  );

  /// In hundredths of a percent. Empty to stop comparing.
  Future<void> setRate(String accountId, int? rate) =>
      _api.call(() => _api.insights.setSavingsRate(accountId, SavingsRateInput(rate: rate)));
}

/// A card as it is sent.
DashboardCardInput cardInput(DashboardCard card) => DashboardCardInput(
  id: card.id,
  title: card.title,
  source_: card.source_,
  measure: card.measure,
  group: card.group,
  split: card.split,
  categories: card.categories,
  tags: card.tags,
  accounts: card.accounts,
  search: card.search,
  limit: card.limit,
  look: card.look,
  period: card.period,
  compare: card.compare,
  text: card.text,
  x: card.x,
  y: card.y,
  w: card.w,
  h: card.h,
);
