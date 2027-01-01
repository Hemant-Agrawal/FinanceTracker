//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class RuleInput {
  /// Returns a new [RuleInput] instance.
  RuleInput({
    required this.spaceId,
    required this.kind,
    required this.text,
    required this.category,
    this.rename,
  });

  String spaceId;

  CategoryKind kind;

  String text;

  String category;

  String? rename;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RuleInput &&
          other.spaceId == spaceId &&
          other.kind == kind &&
          other.text == text &&
          other.category == category &&
          other.rename == rename;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spaceId.hashCode) +
      (kind.hashCode) +
      (text.hashCode) +
      (category.hashCode) +
      (rename == null ? 0 : rename!.hashCode);

  @override
  String toString() => 'RuleInput[spaceId=$spaceId, kind=$kind, text=$text, category=$category, rename=$rename]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spaceId'] = this.spaceId;

    json[r'kind'] = this.kind;

    json[r'text'] = this.text;

    json[r'category'] = this.category;
    if (this.rename != null) {
      json[r'rename'] = this.rename;
    }
    return json;
  }

  /// Returns a new [RuleInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static RuleInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spaceId'), 'Required key "RuleInput[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "RuleInput[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "RuleInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "RuleInput[kind]" has a null value in JSON.');
        assert(json.containsKey(r'text'), 'Required key "RuleInput[text]" is missing from JSON.');
        assert(json[r'text'] != null, 'Required key "RuleInput[text]" has a null value in JSON.');
        assert(json.containsKey(r'category'), 'Required key "RuleInput[category]" is missing from JSON.');
        assert(json[r'category'] != null, 'Required key "RuleInput[category]" has a null value in JSON.');
        return true;
      }());

      return RuleInput(
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        kind: CategoryKind.fromJson(json[r'kind'])!,
        text: mapValueOfType<String>(json, r'text')!,
        category: mapValueOfType<String>(json, r'category')!,
        rename: mapValueOfType<String>(json, r'rename'),
      );
    }
    return null;
  }

  static List<RuleInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <RuleInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = RuleInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, RuleInput> mapFromJson(dynamic json) {
    final map = <String, RuleInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = RuleInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of RuleInput-objects as value to a dart map
  static Map<String, List<RuleInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<RuleInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = RuleInput.listFromJson(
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
    'category',
  };
}
