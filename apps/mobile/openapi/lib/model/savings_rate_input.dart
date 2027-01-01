//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SavingsRateInput {
  /// Returns a new [SavingsRateInput] instance.
  SavingsRateInput({
    required this.rate,
  });

  /// Minimum value: 1
  /// Maximum value: 2000
  int? rate;

  @override
  bool operator ==(Object other) => identical(this, other) || other is SavingsRateInput && other.rate == rate;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (rate == null ? 0 : rate!.hashCode);

  @override
  String toString() => 'SavingsRateInput[rate=$rate]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.rate != null) {
      json[r'rate'] = this.rate;
    } else {
      json[r'rate'] = null;
    }
    return json;
  }

  /// Returns a new [SavingsRateInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SavingsRateInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'rate'), 'Required key "SavingsRateInput[rate]" is missing from JSON.');
        return true;
      }());

      return SavingsRateInput(
        rate: mapValueOfType<int>(json, r'rate'),
      );
    }
    return null;
  }

  static List<SavingsRateInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SavingsRateInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SavingsRateInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SavingsRateInput> mapFromJson(dynamic json) {
    final map = <String, SavingsRateInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SavingsRateInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SavingsRateInput-objects as value to a dart map
  static Map<String, List<SavingsRateInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SavingsRateInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SavingsRateInput.listFromJson(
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
  };
}
