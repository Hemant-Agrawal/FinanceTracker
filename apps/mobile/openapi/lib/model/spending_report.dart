//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SpendingReport {
  /// Returns a new [SpendingReport] instance.
  SpendingReport({
    required this.spent,
    required this.received,
    required this.from,
    required this.to,
    required this.before,
    this.spending = const [],
    this.income = const [],
    this.months = const [],
    this.payees = const [],
  });

  /// Whole paise, so 12550 is ₹125.50.
  int spent;

  /// Whole paise, so 12550 is ₹125.50.
  int received;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String from;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String to;

  /// The period before. For one that is still running, only up to the same day.
  ReportBefore before;

  List<ReportSpending> spending;

  List<ReportIncome> income;

  /// Oldest first. For a single month, the six that end with it.
  List<ReportMonth> months;

  /// Where most was spent.
  List<ReportPayee> payees;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SpendingReport &&
          other.spent == spent &&
          other.received == received &&
          other.from == from &&
          other.to == to &&
          other.before == before &&
          _deepEquality.equals(other.spending, spending) &&
          _deepEquality.equals(other.income, income) &&
          _deepEquality.equals(other.months, months) &&
          _deepEquality.equals(other.payees, payees);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spent.hashCode) +
      (received.hashCode) +
      (from.hashCode) +
      (to.hashCode) +
      (before.hashCode) +
      (spending.hashCode) +
      (income.hashCode) +
      (months.hashCode) +
      (payees.hashCode);

  @override
  String toString() =>
      'SpendingReport[spent=$spent, received=$received, from=$from, to=$to, before=$before, spending=$spending, income=$income, months=$months, payees=$payees]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spent'] = this.spent;

    json[r'received'] = this.received;

    json[r'from'] = this.from;

    json[r'to'] = this.to;

    json[r'before'] = this.before;

    json[r'spending'] = this.spending;

    json[r'income'] = this.income;

    json[r'months'] = this.months;

    json[r'payees'] = this.payees;
    return json;
  }

  /// Returns a new [SpendingReport] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SpendingReport? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spent'), 'Required key "SpendingReport[spent]" is missing from JSON.');
        assert(json[r'spent'] != null, 'Required key "SpendingReport[spent]" has a null value in JSON.');
        assert(json.containsKey(r'received'), 'Required key "SpendingReport[received]" is missing from JSON.');
        assert(json[r'received'] != null, 'Required key "SpendingReport[received]" has a null value in JSON.');
        assert(json.containsKey(r'from'), 'Required key "SpendingReport[from]" is missing from JSON.');
        assert(json[r'from'] != null, 'Required key "SpendingReport[from]" has a null value in JSON.');
        assert(json.containsKey(r'to'), 'Required key "SpendingReport[to]" is missing from JSON.');
        assert(json[r'to'] != null, 'Required key "SpendingReport[to]" has a null value in JSON.');
        assert(json.containsKey(r'before'), 'Required key "SpendingReport[before]" is missing from JSON.');
        assert(json[r'before'] != null, 'Required key "SpendingReport[before]" has a null value in JSON.');
        assert(json.containsKey(r'spending'), 'Required key "SpendingReport[spending]" is missing from JSON.');
        assert(json[r'spending'] != null, 'Required key "SpendingReport[spending]" has a null value in JSON.');
        assert(json.containsKey(r'income'), 'Required key "SpendingReport[income]" is missing from JSON.');
        assert(json[r'income'] != null, 'Required key "SpendingReport[income]" has a null value in JSON.');
        assert(json.containsKey(r'months'), 'Required key "SpendingReport[months]" is missing from JSON.');
        assert(json[r'months'] != null, 'Required key "SpendingReport[months]" has a null value in JSON.');
        assert(json.containsKey(r'payees'), 'Required key "SpendingReport[payees]" is missing from JSON.');
        assert(json[r'payees'] != null, 'Required key "SpendingReport[payees]" has a null value in JSON.');
        return true;
      }());

      return SpendingReport(
        spent: mapValueOfType<int>(json, r'spent')!,
        received: mapValueOfType<int>(json, r'received')!,
        from: mapValueOfType<String>(json, r'from')!,
        to: mapValueOfType<String>(json, r'to')!,
        before: ReportBefore.fromJson(json[r'before'])!,
        spending: ReportSpending.listFromJson(json[r'spending']),
        income: ReportIncome.listFromJson(json[r'income']),
        months: ReportMonth.listFromJson(json[r'months']),
        payees: ReportPayee.listFromJson(json[r'payees']),
      );
    }
    return null;
  }

  static List<SpendingReport> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SpendingReport>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SpendingReport.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SpendingReport> mapFromJson(dynamic json) {
    final map = <String, SpendingReport>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SpendingReport.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SpendingReport-objects as value to a dart map
  static Map<String, List<SpendingReport>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SpendingReport>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SpendingReport.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'spent',
    'received',
    'from',
    'to',
    'before',
    'spending',
    'income',
    'months',
    'payees',
  };
}
