//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SuggestInput {
  /// Returns a new [SuggestInput] instance.
  SuggestInput({
    required this.spaceId,
    required this.kind,
    required this.text,
  });

  String spaceId;

  CategoryKind kind;

  String text;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SuggestInput && other.spaceId == spaceId && other.kind == kind && other.text == text;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spaceId.hashCode) + (kind.hashCode) + (text.hashCode);

  @override
  String toString() => 'SuggestInput[spaceId=$spaceId, kind=$kind, text=$text]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spaceId'] = this.spaceId;

    json[r'kind'] = this.kind;

    json[r'text'] = this.text;
    return json;
  }

  /// Returns a new [SuggestInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SuggestInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spaceId'), 'Required key "SuggestInput[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "SuggestInput[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "SuggestInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "SuggestInput[kind]" has a null value in JSON.');
        assert(json.containsKey(r'text'), 'Required key "SuggestInput[text]" is missing from JSON.');
        assert(json[r'text'] != null, 'Required key "SuggestInput[text]" has a null value in JSON.');
        return true;
      }());

      return SuggestInput(
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        kind: CategoryKind.fromJson(json[r'kind'])!,
        text: mapValueOfType<String>(json, r'text')!,
      );
    }
    return null;
  }

  static List<SuggestInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SuggestInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SuggestInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SuggestInput> mapFromJson(dynamic json) {
    final map = <String, SuggestInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SuggestInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SuggestInput-objects as value to a dart map
  static Map<String, List<SuggestInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SuggestInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SuggestInput.listFromJson(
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
    'kind',
    'text',
  };
}
