//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CategoryInput {
  /// Returns a new [CategoryInput] instance.
  CategoryInput({
    required this.kind,
    required this.name,
    this.icon,
  });

  CategoryKind kind;

  String name;

  String? icon;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CategoryInput && other.kind == kind && other.name == name && other.icon == icon;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (kind.hashCode) + (name.hashCode) + (icon == null ? 0 : icon!.hashCode);

  @override
  String toString() => 'CategoryInput[kind=$kind, name=$name, icon=$icon]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'kind'] = this.kind;

    json[r'name'] = this.name;
    if (this.icon != null) {
      json[r'icon'] = this.icon;
    }
    return json;
  }

  /// Returns a new [CategoryInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CategoryInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'kind'), 'Required key "CategoryInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "CategoryInput[kind]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "CategoryInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "CategoryInput[name]" has a null value in JSON.');
        return true;
      }());

      return CategoryInput(
        kind: CategoryKind.fromJson(json[r'kind'])!,
        name: mapValueOfType<String>(json, r'name')!,
        icon: mapValueOfType<String>(json, r'icon'),
      );
    }
    return null;
  }

  static List<CategoryInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CategoryInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CategoryInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CategoryInput> mapFromJson(dynamic json) {
    final map = <String, CategoryInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CategoryInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CategoryInput-objects as value to a dart map
  static Map<String, List<CategoryInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CategoryInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CategoryInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'kind',
    'name',
  };
}
