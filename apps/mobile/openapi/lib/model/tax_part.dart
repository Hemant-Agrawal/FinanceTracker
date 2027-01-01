//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TaxPart {
  /// Returns a new [TaxPart] instance.
  TaxPart({
    required this.units,
    required this.cost,
    required this.value,
    required this.gain,
  });

  /// In ten-thousandths, so 105000 is 10.5.
  int units;

  /// Whole paise, so 12550 is ₹125.50.
  int cost;

  /// Whole paise, so 12550 is ₹125.50.
  int value;

  /// Whole paise, so 12550 is ₹125.50.
  int gain;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TaxPart && other.units == units && other.cost == cost && other.value == value && other.gain == gain;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (units.hashCode) + (cost.hashCode) + (value.hashCode) + (gain.hashCode);

  @override
  String toString() => 'TaxPart[units=$units, cost=$cost, value=$value, gain=$gain]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'units'] = this.units;

    json[r'cost'] = this.cost;

    json[r'value'] = this.value;

    json[r'gain'] = this.gain;
    return json;
  }

  /// Returns a new [TaxPart] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TaxPart? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'units'), 'Required key "TaxPart[units]" is missing from JSON.');
        assert(json[r'units'] != null, 'Required key "TaxPart[units]" has a null value in JSON.');
        assert(json.containsKey(r'cost'), 'Required key "TaxPart[cost]" is missing from JSON.');
        assert(json[r'cost'] != null, 'Required key "TaxPart[cost]" has a null value in JSON.');
        assert(json.containsKey(r'value'), 'Required key "TaxPart[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "TaxPart[value]" has a null value in JSON.');
        assert(json.containsKey(r'gain'), 'Required key "TaxPart[gain]" is missing from JSON.');
        assert(json[r'gain'] != null, 'Required key "TaxPart[gain]" has a null value in JSON.');
        return true;
      }());

      return TaxPart(
        units: mapValueOfType<int>(json, r'units')!,
        cost: mapValueOfType<int>(json, r'cost')!,
        value: mapValueOfType<int>(json, r'value')!,
        gain: mapValueOfType<int>(json, r'gain')!,
      );
    }
    return null;
  }

  static List<TaxPart> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TaxPart>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TaxPart.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TaxPart> mapFromJson(dynamic json) {
    final map = <String, TaxPart>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TaxPart.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TaxPart-objects as value to a dart map
  static Map<String, List<TaxPart>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TaxPart>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TaxPart.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'units',
    'cost',
    'value',
    'gain',
  };
}
