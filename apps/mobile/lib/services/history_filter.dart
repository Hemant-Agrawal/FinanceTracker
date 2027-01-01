import 'package:flutter/foundation.dart' show immutable, listEquals;
import 'package:richebutler/services/transaction_filter.dart';

/// Which lines of the history someone wants to see.
@immutable
class HistoryFilter {
  const HistoryFilter({
    this.spaceId,
    this.subject,
    this.withEntries = false,
    this.search = '',
    this.searchActions = const [],
    this.areas = const [],
    this.byAi = false,
    this.period = anyTime,
  });

  final String? spaceId;

  /// Only what happened to this one thing.
  final String? subject;

  /// For an account: also what was changed about its transactions.
  final bool withEntries;
  final String search;

  /// Actions whose words fit the search in the language of the app. The server only knows English.
  final List<String> searchActions;

  /// The first parts of the actions.
  final List<String> areas;
  final bool byAi;
  final Period period;

  bool get isEmpty => search.isEmpty && areas.isEmpty && !byAi && period == anyTime;

  @override
  bool operator ==(Object other) =>
      other is HistoryFilter &&
      other.spaceId == spaceId &&
      other.subject == subject &&
      other.withEntries == withEntries &&
      other.search == search &&
      listEquals(other.areas, areas) &&
      other.byAi == byAi &&
      other.period == period;

  @override
  int get hashCode => Object.hash(spaceId, subject, withEntries, search, Object.hashAll(areas), byAi, period);
}
