//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ReportIncome {
  /// Returns a new [ReportIncome] instance.
  ReportIncome({
    required this.name,
    required this.amount,
  });

  String name;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is ReportIncome && other.name == name && other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) + (amount.hashCode);

  @override
  String toString() => 'ReportIncome[name=$name, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'name'] = this.name;

    json[r'amount'] = this.amount;
    return json;
  }

  /// Returns a new [ReportIncome] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ReportIncome? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "ReportIncome[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "ReportIncome[name]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "ReportIncome[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "ReportIncome[amount]" has a null value in JSON.');
        return true;
      }());

      return ReportIncome(
        name: mapValueOfType<String>(json, r'name')!,
        amount: mapValueOfType<int>(json, r'amount')!,
      );
    }
    return null;
  }

  static List<ReportIncome> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ReportIncome>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ReportIncome.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ReportIncome> mapFromJson(dynamic json) {
    final map = <String, ReportIncome>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ReportIncome.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ReportIncome-objects as value to a dart map
  static Map<String, List<ReportIncome>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ReportIncome>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ReportIncome.listFromJson(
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
  };
}
