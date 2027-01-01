//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ReportMonth {
  /// Returns a new [ReportMonth] instance.
  ReportMonth({
    required this.spent,
    required this.received,
    required this.month,
  });

  /// Whole paise, so 12550 is ₹125.50.
  int spent;

  /// Whole paise, so 12550 is ₹125.50.
  int received;

  /// As YYYY-MM.
  String month;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportMonth && other.spent == spent && other.received == received && other.month == month;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spent.hashCode) + (received.hashCode) + (month.hashCode);

  @override
  String toString() => 'ReportMonth[spent=$spent, received=$received, month=$month]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spent'] = this.spent;

    json[r'received'] = this.received;

    json[r'month'] = this.month;
    return json;
  }

  /// Returns a new [ReportMonth] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ReportMonth? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spent'), 'Required key "ReportMonth[spent]" is missing from JSON.');
        assert(json[r'spent'] != null, 'Required key "ReportMonth[spent]" has a null value in JSON.');
        assert(json.containsKey(r'received'), 'Required key "ReportMonth[received]" is missing from JSON.');
        assert(json[r'received'] != null, 'Required key "ReportMonth[received]" has a null value in JSON.');
        assert(json.containsKey(r'month'), 'Required key "ReportMonth[month]" is missing from JSON.');
        assert(json[r'month'] != null, 'Required key "ReportMonth[month]" has a null value in JSON.');
        return true;
      }());

      return ReportMonth(
        spent: mapValueOfType<int>(json, r'spent')!,
        received: mapValueOfType<int>(json, r'received')!,
        month: mapValueOfType<String>(json, r'month')!,
      );
    }
    return null;
  }

  static List<ReportMonth> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ReportMonth>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ReportMonth.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ReportMonth> mapFromJson(dynamic json) {
    final map = <String, ReportMonth>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ReportMonth.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ReportMonth-objects as value to a dart map
  static Map<String, List<ReportMonth>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ReportMonth>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ReportMonth.listFromJson(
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
    'month',
  };
}
