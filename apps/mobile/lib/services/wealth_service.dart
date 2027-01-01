import 'package:richebutler/api/api.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

/// Reads what is owned and owed.
class WealthService {
  const WealthService(this._api);

  final Api _api;

  /// Of one space, or of all of them when empty.
  Future<NetWorth> netWorth(String? spaceId) => _api.read(() => _api.wealth.getNetWorth(space: spaceId));

  Future<List<NetWorthPoint>> history(String? spaceId, ChartRange range, Day today) =>
      _api.read(() => _api.wealth.getNetWorthHistory(today, space: spaceId, range: range));
}
