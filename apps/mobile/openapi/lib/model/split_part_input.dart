//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SplitPartInput {
  /// Returns a new [SplitPartInput] instance.
  SplitPartInput({
    required this.personId,
    required this.value,
  });

  String personId;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int value;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is SplitPartInput && other.personId == personId && other.value == value;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (personId.hashCode) + (value.hashCode);

  @override
  String toString() => 'SplitPartInput[personId=$personId, value=$value]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'personId'] = this.personId;

    json[r'value'] = this.value;
    return json;
  }

  /// Returns a new [SplitPartInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SplitPartInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'personId'), 'Required key "SplitPartInput[personId]" is missing from JSON.');
        assert(json[r'personId'] != null, 'Required key "SplitPartInput[personId]" has a null value in JSON.');
        assert(json.containsKey(r'value'), 'Required key "SplitPartInput[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "SplitPartInput[value]" has a null value in JSON.');
        return true;
      }());

      return SplitPartInput(
        personId: mapValueOfType<String>(json, r'personId')!,
        value: mapValueOfType<int>(json, r'value')!,
      );
    }
    return null;
  }

  static List<SplitPartInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SplitPartInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SplitPartInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SplitPartInput> mapFromJson(dynamic json) {
    final map = <String, SplitPartInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SplitPartInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SplitPartInput-objects as value to a dart map
  static Map<String, List<SplitPartInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SplitPartInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SplitPartInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'personId',
    'value',
  };
}
