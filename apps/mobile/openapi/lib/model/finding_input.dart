//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class FindingInput {
  /// Returns a new [FindingInput] instance.
  FindingInput({
    required this.spaceId,
    required this.key,
    required this.done,
  });

  String spaceId;

  String key;

  bool done;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is FindingInput && other.spaceId == spaceId && other.key == key && other.done == done;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spaceId.hashCode) + (key.hashCode) + (done.hashCode);

  @override
  String toString() => 'FindingInput[spaceId=$spaceId, key=$key, done=$done]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spaceId'] = this.spaceId;

    json[r'key'] = this.key;

    json[r'done'] = this.done;
    return json;
  }

  /// Returns a new [FindingInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static FindingInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spaceId'), 'Required key "FindingInput[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "FindingInput[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'key'), 'Required key "FindingInput[key]" is missing from JSON.');
        assert(json[r'key'] != null, 'Required key "FindingInput[key]" has a null value in JSON.');
        assert(json.containsKey(r'done'), 'Required key "FindingInput[done]" is missing from JSON.');
        assert(json[r'done'] != null, 'Required key "FindingInput[done]" has a null value in JSON.');
        return true;
      }());

      return FindingInput(
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        key: mapValueOfType<String>(json, r'key')!,
        done: mapValueOfType<bool>(json, r'done')!,
      );
    }
    return null;
  }

  static List<FindingInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <FindingInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = FindingInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, FindingInput> mapFromJson(dynamic json) {
    final map = <String, FindingInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = FindingInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of FindingInput-objects as value to a dart map
  static Map<String, List<FindingInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<FindingInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = FindingInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'spaceId',
    'key',
    'done',
  };
}
