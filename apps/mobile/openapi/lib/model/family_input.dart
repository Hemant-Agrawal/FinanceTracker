//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class FamilyInput {
  /// Returns a new [FamilyInput] instance.
  FamilyInput({
    required this.familyId,
  });

  String familyId;

  @override
  bool operator ==(Object other) => identical(this, other) || other is FamilyInput && other.familyId == familyId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (familyId.hashCode);

  @override
  String toString() => 'FamilyInput[familyId=$familyId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'familyId'] = this.familyId;
    return json;
  }

  /// Returns a new [FamilyInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static FamilyInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'familyId'), 'Required key "FamilyInput[familyId]" is missing from JSON.');
        assert(json[r'familyId'] != null, 'Required key "FamilyInput[familyId]" has a null value in JSON.');
        return true;
      }());

      return FamilyInput(
        familyId: mapValueOfType<String>(json, r'familyId')!,
      );
    }
    return null;
  }

  static List<FamilyInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <FamilyInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = FamilyInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, FamilyInput> mapFromJson(dynamic json) {
    final map = <String, FamilyInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = FamilyInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of FamilyInput-objects as value to a dart map
  static Map<String, List<FamilyInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<FamilyInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = FamilyInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'familyId',
  };
}
