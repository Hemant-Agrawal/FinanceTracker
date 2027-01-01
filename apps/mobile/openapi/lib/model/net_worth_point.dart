//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class NetWorthPoint {
  /// Returns a new [NetWorthPoint] instance.
  NetWorthPoint({
    required this.date,
    required this.owned,
    required this.owed,
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  /// Whole paise, so 12550 is ₹125.50.
  int owned;

  /// Whole paise, so 12550 is ₹125.50.
  int owed;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is NetWorthPoint && other.date == date && other.owned == owned && other.owed == owed;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) + (owned.hashCode) + (owed.hashCode);

  @override
  String toString() => 'NetWorthPoint[date=$date, owned=$owned, owed=$owed]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'owned'] = this.owned;

    json[r'owed'] = this.owed;
    return json;
  }

  /// Returns a new [NetWorthPoint] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static NetWorthPoint? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "NetWorthPoint[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "NetWorthPoint[date]" has a null value in JSON.');
        assert(json.containsKey(r'owned'), 'Required key "NetWorthPoint[owned]" is missing from JSON.');
        assert(json[r'owned'] != null, 'Required key "NetWorthPoint[owned]" has a null value in JSON.');
        assert(json.containsKey(r'owed'), 'Required key "NetWorthPoint[owed]" is missing from JSON.');
        assert(json[r'owed'] != null, 'Required key "NetWorthPoint[owed]" has a null value in JSON.');
        return true;
      }());

      return NetWorthPoint(
        date: mapValueOfType<String>(json, r'date')!,
        owned: mapValueOfType<int>(json, r'owned')!,
        owed: mapValueOfType<int>(json, r'owed')!,
      );
    }
    return null;
  }

  static List<NetWorthPoint> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NetWorthPoint>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NetWorthPoint.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, NetWorthPoint> mapFromJson(dynamic json) {
    final map = <String, NetWorthPoint>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = NetWorthPoint.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of NetWorthPoint-objects as value to a dart map
  static Map<String, List<NetWorthPoint>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<NetWorthPoint>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = NetWorthPoint.listFromJson(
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
    'owned',
    'owed',
  };
}
