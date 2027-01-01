//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class NetWorth {
  /// Returns a new [NetWorth] instance.
  NetWorth({
    this.owned = const [],
    this.owed = const [],
    required this.totalOwned,
    required this.totalOwed,
    required this.net,
  });

  List<NetWorthGroup> owned;

  List<NetWorthGroup> owed;

  /// Whole paise, so 12550 is ₹125.50.
  int totalOwned;

  /// Whole paise, so 12550 is ₹125.50.
  int totalOwed;

  /// Whole paise, so 12550 is ₹125.50.
  int net;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is NetWorth &&
          _deepEquality.equals(other.owned, owned) &&
          _deepEquality.equals(other.owed, owed) &&
          other.totalOwned == totalOwned &&
          other.totalOwed == totalOwed &&
          other.net == net;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (owned.hashCode) + (owed.hashCode) + (totalOwned.hashCode) + (totalOwed.hashCode) + (net.hashCode);

  @override
  String toString() => 'NetWorth[owned=$owned, owed=$owed, totalOwned=$totalOwned, totalOwed=$totalOwed, net=$net]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'owned'] = this.owned;

    json[r'owed'] = this.owed;

    json[r'totalOwned'] = this.totalOwned;

    json[r'totalOwed'] = this.totalOwed;

    json[r'net'] = this.net;
    return json;
  }

  /// Returns a new [NetWorth] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static NetWorth? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'owned'), 'Required key "NetWorth[owned]" is missing from JSON.');
        assert(json[r'owned'] != null, 'Required key "NetWorth[owned]" has a null value in JSON.');
        assert(json.containsKey(r'owed'), 'Required key "NetWorth[owed]" is missing from JSON.');
        assert(json[r'owed'] != null, 'Required key "NetWorth[owed]" has a null value in JSON.');
        assert(json.containsKey(r'totalOwned'), 'Required key "NetWorth[totalOwned]" is missing from JSON.');
        assert(json[r'totalOwned'] != null, 'Required key "NetWorth[totalOwned]" has a null value in JSON.');
        assert(json.containsKey(r'totalOwed'), 'Required key "NetWorth[totalOwed]" is missing from JSON.');
        assert(json[r'totalOwed'] != null, 'Required key "NetWorth[totalOwed]" has a null value in JSON.');
        assert(json.containsKey(r'net'), 'Required key "NetWorth[net]" is missing from JSON.');
        assert(json[r'net'] != null, 'Required key "NetWorth[net]" has a null value in JSON.');
        return true;
      }());

      return NetWorth(
        owned: NetWorthGroup.listFromJson(json[r'owned']),
        owed: NetWorthGroup.listFromJson(json[r'owed']),
        totalOwned: mapValueOfType<int>(json, r'totalOwned')!,
        totalOwed: mapValueOfType<int>(json, r'totalOwed')!,
        net: mapValueOfType<int>(json, r'net')!,
      );
    }
    return null;
  }

  static List<NetWorth> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NetWorth>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NetWorth.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, NetWorth> mapFromJson(dynamic json) {
    final map = <String, NetWorth>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = NetWorth.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of NetWorth-objects as value to a dart map
  static Map<String, List<NetWorth>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<NetWorth>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = NetWorth.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'owned',
    'owed',
    'totalOwned',
    'totalOwed',
    'net',
  };
}
