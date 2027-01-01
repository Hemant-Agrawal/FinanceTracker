//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TodaySummary {
  /// Returns a new [TodaySummary] instance.
  TodaySummary({
    required this.income,
    required this.spent,
    required this.saved,
    required this.stillDue,
    required this.left,
    this.dues = const [],
    required this.netWorth,
    required this.accountCount,
    this.recent = const [],
  });

  /// Whole paise, so 12550 is ₹125.50.
  int income;

  /// Whole paise, so 12550 is ₹125.50.
  int spent;

  /// Whole paise moved into investments, so no longer free to spend.
  int saved;

  /// Whole paise of bills, EMIs and SIPs not paid yet, up to the end of the month.
  int stillDue;

  /// Whole paise, so 12550 is ₹125.50.
  int left;

  /// Late payments and those of the next 7 days, soonest first.
  List<DueItem> dues;

  /// Whole paise, so 12550 is ₹125.50.
  int netWorth;

  int accountCount;

  List<Transaction> recent;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TodaySummary &&
          other.income == income &&
          other.spent == spent &&
          other.saved == saved &&
          other.stillDue == stillDue &&
          other.left == left &&
          _deepEquality.equals(other.dues, dues) &&
          other.netWorth == netWorth &&
          other.accountCount == accountCount &&
          _deepEquality.equals(other.recent, recent);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (income.hashCode) +
      (spent.hashCode) +
      (saved.hashCode) +
      (stillDue.hashCode) +
      (left.hashCode) +
      (dues.hashCode) +
      (netWorth.hashCode) +
      (accountCount.hashCode) +
      (recent.hashCode);

  @override
  String toString() =>
      'TodaySummary[income=$income, spent=$spent, saved=$saved, stillDue=$stillDue, left=$left, dues=$dues, netWorth=$netWorth, accountCount=$accountCount, recent=$recent]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'income'] = this.income;

    json[r'spent'] = this.spent;

    json[r'saved'] = this.saved;

    json[r'stillDue'] = this.stillDue;

    json[r'left'] = this.left;

    json[r'dues'] = this.dues;

    json[r'netWorth'] = this.netWorth;

    json[r'accountCount'] = this.accountCount;

    json[r'recent'] = this.recent;
    return json;
  }

  /// Returns a new [TodaySummary] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TodaySummary? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'income'), 'Required key "TodaySummary[income]" is missing from JSON.');
        assert(json[r'income'] != null, 'Required key "TodaySummary[income]" has a null value in JSON.');
        assert(json.containsKey(r'spent'), 'Required key "TodaySummary[spent]" is missing from JSON.');
        assert(json[r'spent'] != null, 'Required key "TodaySummary[spent]" has a null value in JSON.');
        assert(json.containsKey(r'saved'), 'Required key "TodaySummary[saved]" is missing from JSON.');
        assert(json[r'saved'] != null, 'Required key "TodaySummary[saved]" has a null value in JSON.');
        assert(json.containsKey(r'stillDue'), 'Required key "TodaySummary[stillDue]" is missing from JSON.');
        assert(json[r'stillDue'] != null, 'Required key "TodaySummary[stillDue]" has a null value in JSON.');
        assert(json.containsKey(r'left'), 'Required key "TodaySummary[left]" is missing from JSON.');
        assert(json[r'left'] != null, 'Required key "TodaySummary[left]" has a null value in JSON.');
        assert(json.containsKey(r'dues'), 'Required key "TodaySummary[dues]" is missing from JSON.');
        assert(json[r'dues'] != null, 'Required key "TodaySummary[dues]" has a null value in JSON.');
        assert(json.containsKey(r'netWorth'), 'Required key "TodaySummary[netWorth]" is missing from JSON.');
        assert(json[r'netWorth'] != null, 'Required key "TodaySummary[netWorth]" has a null value in JSON.');
        assert(json.containsKey(r'accountCount'), 'Required key "TodaySummary[accountCount]" is missing from JSON.');
        assert(json[r'accountCount'] != null, 'Required key "TodaySummary[accountCount]" has a null value in JSON.');
        assert(json.containsKey(r'recent'), 'Required key "TodaySummary[recent]" is missing from JSON.');
        assert(json[r'recent'] != null, 'Required key "TodaySummary[recent]" has a null value in JSON.');
        return true;
      }());

      return TodaySummary(
        income: mapValueOfType<int>(json, r'income')!,
        spent: mapValueOfType<int>(json, r'spent')!,
        saved: mapValueOfType<int>(json, r'saved')!,
        stillDue: mapValueOfType<int>(json, r'stillDue')!,
        left: mapValueOfType<int>(json, r'left')!,
        dues: DueItem.listFromJson(json[r'dues']),
        netWorth: mapValueOfType<int>(json, r'netWorth')!,
        accountCount: mapValueOfType<int>(json, r'accountCount')!,
        recent: Transaction.listFromJson(json[r'recent']),
      );
    }
    return null;
  }

  static List<TodaySummary> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TodaySummary>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TodaySummary.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TodaySummary> mapFromJson(dynamic json) {
    final map = <String, TodaySummary>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TodaySummary.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TodaySummary-objects as value to a dart map
  static Map<String, List<TodaySummary>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TodaySummary>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TodaySummary.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'income',
    'spent',
    'saved',
    'stillDue',
    'left',
    'dues',
    'netWorth',
    'accountCount',
    'recent',
  };
}
