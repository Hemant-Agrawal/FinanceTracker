//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CategoryChangeInput {
  /// Returns a new [CategoryChangeInput] instance.
  CategoryChangeInput({
    this.name,
    this.hidden,
    this.icon,
  });

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? name;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  bool? hidden;

  String? icon;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CategoryChangeInput && other.name == name && other.hidden == hidden && other.icon == icon;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name == null ? 0 : name!.hashCode) +
      (hidden == null ? 0 : hidden!.hashCode) +
      (icon == null ? 0 : icon!.hashCode);

  @override
  String toString() => 'CategoryChangeInput[name=$name, hidden=$hidden, icon=$icon]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.name != null) {
      json[r'name'] = this.name;
    }
    if (this.hidden != null) {
      json[r'hidden'] = this.hidden;
    }
    if (this.icon != null) {
      json[r'icon'] = this.icon;
    }
    return json;
  }

  /// Returns a new [CategoryChangeInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CategoryChangeInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        return true;
      }());

      return CategoryChangeInput(
        name: mapValueOfType<String>(json, r'name'),
        hidden: mapValueOfType<bool>(json, r'hidden'),
        icon: mapValueOfType<String>(json, r'icon'),
      );
    }
    return null;
  }

  static List<CategoryChangeInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CategoryChangeInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CategoryChangeInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CategoryChangeInput> mapFromJson(dynamic json) {
    final map = <String, CategoryChangeInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CategoryChangeInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CategoryChangeInput-objects as value to a dart map
  static Map<String, List<CategoryChangeInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CategoryChangeInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CategoryChangeInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{};
}
