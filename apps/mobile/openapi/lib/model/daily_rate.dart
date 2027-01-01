//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class DailyRate {
  /// Returns a new [DailyRate] instance.
  DailyRate({
    required this.rate,
    required this.date,
  });

  /// Rupees for one unit, times a million. ₹92.9 for a dollar is 92900000.
  int rate;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is DailyRate && other.rate == rate && other.date == date;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (rate.hashCode) + (date.hashCode);

  @override
  String toString() => 'DailyRate[rate=$rate, date=$date]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'rate'] = this.rate;

    json[r'date'] = this.date;
    return json;
  }

  /// Returns a new [DailyRate] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static DailyRate? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'rate'), 'Required key "DailyRate[rate]" is missing from JSON.');
        assert(json[r'rate'] != null, 'Required key "DailyRate[rate]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "DailyRate[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "DailyRate[date]" has a null value in JSON.');
        return true;
      }());

      return DailyRate(
        rate: mapValueOfType<int>(json, r'rate')!,
        date: mapValueOfType<String>(json, r'date')!,
      );
    }
    return null;
  }

  static List<DailyRate> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DailyRate>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DailyRate.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, DailyRate> mapFromJson(dynamic json) {
    final map = <String, DailyRate>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = DailyRate.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of DailyRate-objects as value to a dart map
  static Map<String, List<DailyRate>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<DailyRate>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = DailyRate.listFromJson(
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
