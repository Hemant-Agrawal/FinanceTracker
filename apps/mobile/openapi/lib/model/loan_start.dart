//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class LoanStart {
  /// Returns a new [LoanStart] instance.
  LoanStart({
    required this.amount,
    required this.date,
  });

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is LoanStart && other.amount == amount && other.date == date;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (amount.hashCode) + (date.hashCode);

  @override
  String toString() => 'LoanStart[amount=$amount, date=$date]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'amount'] = this.amount;

    json[r'date'] = this.date;
    return json;
  }

  /// Returns a new [LoanStart] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static LoanStart? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'amount'), 'Required key "LoanStart[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "LoanStart[amount]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "LoanStart[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "LoanStart[date]" has a null value in JSON.');
        return true;
      }());

      return LoanStart(
        amount: mapValueOfType<int>(json, r'amount')!,
        date: mapValueOfType<String>(json, r'date')!,
      );
    }
    return null;
  }

  static List<LoanStart> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <LoanStart>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = LoanStart.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, LoanStart> mapFromJson(dynamic json) {
    final map = <String, LoanStart>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = LoanStart.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of LoanStart-objects as value to a dart map
  static Map<String, List<LoanStart>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<LoanStart>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = LoanStart.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'amount',
    'date',
  };
}
