//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TaxWait {
  /// Returns a new [TaxWait] instance.
  TaxWait({
    required this.date,
    required this.units,
    required this.gain,
    required this.saves,
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  /// In ten-thousandths, so 105000 is 10.5.
  int units;

  /// Whole paise, so 12550 is ₹125.50.
  int gain;

  /// Whole paise, so 12550 is ₹125.50.
  int saves;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TaxWait && other.date == date && other.units == units && other.gain == gain && other.saves == saves;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) + (units.hashCode) + (gain.hashCode) + (saves.hashCode);

  @override
  String toString() => 'TaxWait[date=$date, units=$units, gain=$gain, saves=$saves]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'units'] = this.units;

    json[r'gain'] = this.gain;

    json[r'saves'] = this.saves;
    return json;
  }

  /// Returns a new [TaxWait] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TaxWait? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "TaxWait[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "TaxWait[date]" has a null value in JSON.');
        assert(json.containsKey(r'units'), 'Required key "TaxWait[units]" is missing from JSON.');
        assert(json[r'units'] != null, 'Required key "TaxWait[units]" has a null value in JSON.');
        assert(json.containsKey(r'gain'), 'Required key "TaxWait[gain]" is missing from JSON.');
        assert(json[r'gain'] != null, 'Required key "TaxWait[gain]" has a null value in JSON.');
        assert(json.containsKey(r'saves'), 'Required key "TaxWait[saves]" is missing from JSON.');
        assert(json[r'saves'] != null, 'Required key "TaxWait[saves]" has a null value in JSON.');
        return true;
      }());

      return TaxWait(
        date: mapValueOfType<String>(json, r'date')!,
        units: mapValueOfType<int>(json, r'units')!,
        gain: mapValueOfType<int>(json, r'gain')!,
        saves: mapValueOfType<int>(json, r'saves')!,
      );
    }
    return null;
  }

  static List<TaxWait> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TaxWait>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TaxWait.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TaxWait> mapFromJson(dynamic json) {
    final map = <String, TaxWait>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TaxWait.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TaxWait-objects as value to a dart map
  static Map<String, List<TaxWait>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TaxWait>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TaxWait.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'date',
    'units',
    'gain',
    'saves',
  };
}
