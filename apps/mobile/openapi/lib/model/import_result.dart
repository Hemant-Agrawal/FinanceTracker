//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ImportResult {
  /// Returns a new [ImportResult] instance.
  ImportResult({
    required this.batchId,
    required this.added,
    required this.linked,
  });

  String batchId;

  int added;

  /// Rows that matched what was there already.
  int linked;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ImportResult && other.batchId == batchId && other.added == added && other.linked == linked;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (batchId.hashCode) + (added.hashCode) + (linked.hashCode);

  @override
  String toString() => 'ImportResult[batchId=$batchId, added=$added, linked=$linked]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'batchId'] = this.batchId;

    json[r'added'] = this.added;

    json[r'linked'] = this.linked;
    return json;
  }

  /// Returns a new [ImportResult] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ImportResult? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'batchId'), 'Required key "ImportResult[batchId]" is missing from JSON.');
        assert(json[r'batchId'] != null, 'Required key "ImportResult[batchId]" has a null value in JSON.');
        assert(json.containsKey(r'added'), 'Required key "ImportResult[added]" is missing from JSON.');
        assert(json[r'added'] != null, 'Required key "ImportResult[added]" has a null value in JSON.');
        assert(json.containsKey(r'linked'), 'Required key "ImportResult[linked]" is missing from JSON.');
        assert(json[r'linked'] != null, 'Required key "ImportResult[linked]" has a null value in JSON.');
        return true;
      }());

      return ImportResult(
        batchId: mapValueOfType<String>(json, r'batchId')!,
        added: mapValueOfType<int>(json, r'added')!,
        linked: mapValueOfType<int>(json, r'linked')!,
      );
    }
    return null;
  }

  static List<ImportResult> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ImportResult>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ImportResult.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ImportResult> mapFromJson(dynamic json) {
    final map = <String, ImportResult>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ImportResult.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ImportResult-objects as value to a dart map
  static Map<String, List<ImportResult>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ImportResult>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ImportResult.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'batchId',
    'added',
    'linked',
  };
}
