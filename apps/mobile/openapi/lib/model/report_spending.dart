//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ReportSpending {
  /// Returns a new [ReportSpending] instance.
  ReportSpending({
    required this.name,
    required this.amount,
    required this.before,
  });

  String name;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  /// Whole paise, so 12550 is ₹125.50.
  int before;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportSpending && other.name == name && other.amount == amount && other.before == before;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) + (amount.hashCode) + (before.hashCode);

  @override
  String toString() => 'ReportSpending[name=$name, amount=$amount, before=$before]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'name'] = this.name;

    json[r'amount'] = this.amount;

    json[r'before'] = this.before;
    return json;
  }

  /// Returns a new [ReportSpending] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ReportSpending? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "ReportSpending[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "ReportSpending[name]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "ReportSpending[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "ReportSpending[amount]" has a null value in JSON.');
        assert(json.containsKey(r'before'), 'Required key "ReportSpending[before]" is missing from JSON.');
        assert(json[r'before'] != null, 'Required key "ReportSpending[before]" has a null value in JSON.');
        return true;
      }());

      return ReportSpending(
        name: mapValueOfType<String>(json, r'name')!,
        amount: mapValueOfType<int>(json, r'amount')!,
        before: mapValueOfType<int>(json, r'before')!,
      );
    }
    return null;
  }

  static List<ReportSpending> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ReportSpending>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ReportSpending.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ReportSpending> mapFromJson(dynamic json) {
    final map = <String, ReportSpending>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ReportSpending.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ReportSpending-objects as value to a dart map
  static Map<String, List<ReportSpending>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ReportSpending>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ReportSpending.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'name',
    'amount',
    'before',
  };
}
