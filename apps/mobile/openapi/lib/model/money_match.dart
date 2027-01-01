//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class MoneyMatch {
  /// Returns a new [MoneyMatch] instance.
  MoneyMatch({
    required this.id,
    required this.date,
    required this.description,
    required this.account,
    required this.amount,
  });

  String id;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  String description;

  String account;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MoneyMatch &&
          other.id == id &&
          other.date == date &&
          other.description == description &&
          other.account == account &&
          other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (date.hashCode) + (description.hashCode) + (account.hashCode) + (amount.hashCode);

  @override
  String toString() => 'MoneyMatch[id=$id, date=$date, description=$description, account=$account, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'date'] = this.date;

    json[r'description'] = this.description;

    json[r'account'] = this.account;

    json[r'amount'] = this.amount;
    return json;
  }

  /// Returns a new [MoneyMatch] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static MoneyMatch? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "MoneyMatch[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "MoneyMatch[id]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "MoneyMatch[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "MoneyMatch[date]" has a null value in JSON.');
        assert(json.containsKey(r'description'), 'Required key "MoneyMatch[description]" is missing from JSON.');
        assert(json[r'description'] != null, 'Required key "MoneyMatch[description]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "MoneyMatch[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "MoneyMatch[account]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "MoneyMatch[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "MoneyMatch[amount]" has a null value in JSON.');
        return true;
      }());

      return MoneyMatch(
        id: mapValueOfType<String>(json, r'id')!,
        date: mapValueOfType<String>(json, r'date')!,
        description: mapValueOfType<String>(json, r'description')!,
        account: mapValueOfType<String>(json, r'account')!,
        amount: mapValueOfType<int>(json, r'amount')!,
      );
    }
    return null;
  }

  static List<MoneyMatch> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <MoneyMatch>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = MoneyMatch.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, MoneyMatch> mapFromJson(dynamic json) {
    final map = <String, MoneyMatch>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = MoneyMatch.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of MoneyMatch-objects as value to a dart map
  static Map<String, List<MoneyMatch>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<MoneyMatch>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = MoneyMatch.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'date',
    'description',
    'account',
    'amount',
  };
}
