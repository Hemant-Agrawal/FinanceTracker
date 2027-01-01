//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class LaterPrepayment {
  /// Returns a new [LaterPrepayment] instance.
  LaterPrepayment({
    required this.afterMonths,
    required this.saved,
  });

  int afterMonths;

  /// Whole paise, so 12550 is ₹125.50.
  int saved;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is LaterPrepayment && other.afterMonths == afterMonths && other.saved == saved;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (afterMonths.hashCode) + (saved.hashCode);

  @override
  String toString() => 'LaterPrepayment[afterMonths=$afterMonths, saved=$saved]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'afterMonths'] = this.afterMonths;

    json[r'saved'] = this.saved;
    return json;
  }

  /// Returns a new [LaterPrepayment] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static LaterPrepayment? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'afterMonths'), 'Required key "LaterPrepayment[afterMonths]" is missing from JSON.');
        assert(json[r'afterMonths'] != null, 'Required key "LaterPrepayment[afterMonths]" has a null value in JSON.');
        assert(json.containsKey(r'saved'), 'Required key "LaterPrepayment[saved]" is missing from JSON.');
        assert(json[r'saved'] != null, 'Required key "LaterPrepayment[saved]" has a null value in JSON.');
        return true;
      }());

      return LaterPrepayment(
        afterMonths: mapValueOfType<int>(json, r'afterMonths')!,
        saved: mapValueOfType<int>(json, r'saved')!,
      );
    }
    return null;
  }

  static List<LaterPrepayment> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <LaterPrepayment>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = LaterPrepayment.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, LaterPrepayment> mapFromJson(dynamic json) {
    final map = <String, LaterPrepayment>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = LaterPrepayment.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of LaterPrepayment-objects as value to a dart map
  static Map<String, List<LaterPrepayment>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<LaterPrepayment>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = LaterPrepayment.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'afterMonths',
    'saved',
  };
}
