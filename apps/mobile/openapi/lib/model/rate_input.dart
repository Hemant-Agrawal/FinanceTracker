//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class RateInput {
  /// Returns a new [RateInput] instance.
  RateInput({
    required this.rate,
    required this.date,
  });

  /// Minimum value: 0
  /// Maximum value: 100000000000
  int rate;

  String date;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is RateInput && other.rate == rate && other.date == date;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (rate.hashCode) + (date.hashCode);

  @override
  String toString() => 'RateInput[rate=$rate, date=$date]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'rate'] = this.rate;

    json[r'date'] = this.date;
    return json;
  }

  /// Returns a new [RateInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static RateInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'rate'), 'Required key "RateInput[rate]" is missing from JSON.');
        assert(json[r'rate'] != null, 'Required key "RateInput[rate]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "RateInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "RateInput[date]" has a null value in JSON.');
        return true;
      }());

      return RateInput(
        rate: mapValueOfType<int>(json, r'rate')!,
        date: mapValueOfType<String>(json, r'date')!,
      );
    }
    return null;
  }

  static List<RateInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <RateInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = RateInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, RateInput> mapFromJson(dynamic json) {
    final map = <String, RateInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = RateInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of RateInput-objects as value to a dart map
  static Map<String, List<RateInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<RateInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = RateInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'rate',
    'date',
  };
}
