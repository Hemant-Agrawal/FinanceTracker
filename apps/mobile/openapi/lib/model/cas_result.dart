//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CasResult {
  /// Returns a new [CasResult] instance.
  CasResult({
    required this.id,
    required this.funds,
    required this.entries,
  });

  String id;

  int funds;

  int entries;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CasResult && other.id == id && other.funds == funds && other.entries == entries;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (funds.hashCode) + (entries.hashCode);

  @override
  String toString() => 'CasResult[id=$id, funds=$funds, entries=$entries]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'funds'] = this.funds;

    json[r'entries'] = this.entries;
    return json;
  }

  /// Returns a new [CasResult] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CasResult? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "CasResult[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "CasResult[id]" has a null value in JSON.');
        assert(json.containsKey(r'funds'), 'Required key "CasResult[funds]" is missing from JSON.');
        assert(json[r'funds'] != null, 'Required key "CasResult[funds]" has a null value in JSON.');
        assert(json.containsKey(r'entries'), 'Required key "CasResult[entries]" is missing from JSON.');
        assert(json[r'entries'] != null, 'Required key "CasResult[entries]" has a null value in JSON.');
        return true;
      }());

      return CasResult(
        id: mapValueOfType<String>(json, r'id')!,
        funds: mapValueOfType<int>(json, r'funds')!,
        entries: mapValueOfType<int>(json, r'entries')!,
      );
    }
    return null;
  }

  static List<CasResult> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CasResult>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CasResult.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CasResult> mapFromJson(dynamic json) {
    final map = <String, CasResult>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CasResult.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CasResult-objects as value to a dart map
  static Map<String, List<CasResult>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CasResult>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CasResult.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'funds',
    'entries',
  };
}
