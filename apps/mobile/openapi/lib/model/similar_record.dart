//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SimilarRecord {
  /// Returns a new [SimilarRecord] instance.
  SimilarRecord({
    required this.line,
    required this.date,
    required this.description,
    required this.account,
    required this.currency,
    required this.decimals,
    required this.amount,
    required this.like,
  });

  int line;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  String description;

  String account;

  /// Three letters, such as USD.
  String currency;

  /// How many decimals `amount` stands for: 2 for most, none for yen, 3 for Kuwaiti dinar.
  int decimals;

  /// Whole units of the smallest coin of the currency, see `decimals`.
  int amount;

  SimilarTo like;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SimilarRecord &&
          other.line == line &&
          other.date == date &&
          other.description == description &&
          other.account == account &&
          other.currency == currency &&
          other.decimals == decimals &&
          other.amount == amount &&
          other.like == like;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (line.hashCode) +
      (date.hashCode) +
      (description.hashCode) +
      (account.hashCode) +
      (currency.hashCode) +
      (decimals.hashCode) +
      (amount.hashCode) +
      (like.hashCode);

  @override
  String toString() =>
      'SimilarRecord[line=$line, date=$date, description=$description, account=$account, currency=$currency, decimals=$decimals, amount=$amount, like=$like]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'line'] = this.line;

    json[r'date'] = this.date;

    json[r'description'] = this.description;

    json[r'account'] = this.account;

    json[r'currency'] = this.currency;

    json[r'decimals'] = this.decimals;

    json[r'amount'] = this.amount;

    json[r'like'] = this.like;
    return json;
  }

  /// Returns a new [SimilarRecord] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SimilarRecord? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'line'), 'Required key "SimilarRecord[line]" is missing from JSON.');
        assert(json[r'line'] != null, 'Required key "SimilarRecord[line]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "SimilarRecord[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "SimilarRecord[date]" has a null value in JSON.');
        assert(json.containsKey(r'description'), 'Required key "SimilarRecord[description]" is missing from JSON.');
        assert(json[r'description'] != null, 'Required key "SimilarRecord[description]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "SimilarRecord[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "SimilarRecord[account]" has a null value in JSON.');
        assert(json.containsKey(r'currency'), 'Required key "SimilarRecord[currency]" is missing from JSON.');
        assert(json[r'currency'] != null, 'Required key "SimilarRecord[currency]" has a null value in JSON.');
        assert(json.containsKey(r'decimals'), 'Required key "SimilarRecord[decimals]" is missing from JSON.');
        assert(json[r'decimals'] != null, 'Required key "SimilarRecord[decimals]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "SimilarRecord[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "SimilarRecord[amount]" has a null value in JSON.');
        assert(json.containsKey(r'like'), 'Required key "SimilarRecord[like]" is missing from JSON.');
        assert(json[r'like'] != null, 'Required key "SimilarRecord[like]" has a null value in JSON.');
        return true;
      }());

      return SimilarRecord(
        line: mapValueOfType<int>(json, r'line')!,
        date: mapValueOfType<String>(json, r'date')!,
        description: mapValueOfType<String>(json, r'description')!,
        account: mapValueOfType<String>(json, r'account')!,
        currency: mapValueOfType<String>(json, r'currency')!,
        decimals: mapValueOfType<int>(json, r'decimals')!,
        amount: mapValueOfType<int>(json, r'amount')!,
        like: SimilarTo.fromJson(json[r'like'])!,
      );
    }
    return null;
  }

  static List<SimilarRecord> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SimilarRecord>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SimilarRecord.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SimilarRecord> mapFromJson(dynamic json) {
    final map = <String, SimilarRecord>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SimilarRecord.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SimilarRecord-objects as value to a dart map
  static Map<String, List<SimilarRecord>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SimilarRecord>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SimilarRecord.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'line',
    'date',
    'description',
    'account',
    'currency',
    'decimals',
    'amount',
    'like',
  };
}
