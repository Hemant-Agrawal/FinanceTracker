//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Category {
  /// Returns a new [Category] instance.
  Category({
    required this.id,
    required this.kind,
    required this.name,
    required this.hidden,
    required this.icon,
    required this.standardName,
    required this.isFallback,
  });

  String id;

  CategoryKind kind;

  String name;

  /// No longer offered for new transactions. Older ones keep it.
  bool hidden;

  /// Name of the picture someone chose.
  String? icon;

  /// What a starting category was called at first.
  String? standardName;

  /// Everything that fits nowhere else ends up here.
  bool isFallback;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Category &&
          other.id == id &&
          other.kind == kind &&
          other.name == name &&
          other.hidden == hidden &&
          other.icon == icon &&
          other.standardName == standardName &&
          other.isFallback == isFallback;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (kind.hashCode) +
      (name.hashCode) +
      (hidden.hashCode) +
      (icon == null ? 0 : icon!.hashCode) +
      (standardName == null ? 0 : standardName!.hashCode) +
      (isFallback.hashCode);

  @override
  String toString() =>
      'Category[id=$id, kind=$kind, name=$name, hidden=$hidden, icon=$icon, standardName=$standardName, isFallback=$isFallback]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'kind'] = this.kind;

    json[r'name'] = this.name;

    json[r'hidden'] = this.hidden;
    if (this.icon != null) {
      json[r'icon'] = this.icon;
    } else {
      json[r'icon'] = null;
    }
    if (this.standardName != null) {
      json[r'standardName'] = this.standardName;
    } else {
      json[r'standardName'] = null;
    }

    json[r'isFallback'] = this.isFallback;
    return json;
  }

  /// Returns a new [Category] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Category? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Category[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Category[id]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "Category[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "Category[kind]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Category[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Category[name]" has a null value in JSON.');
        assert(json.containsKey(r'hidden'), 'Required key "Category[hidden]" is missing from JSON.');
        assert(json[r'hidden'] != null, 'Required key "Category[hidden]" has a null value in JSON.');
        assert(json.containsKey(r'icon'), 'Required key "Category[icon]" is missing from JSON.');
        assert(json.containsKey(r'standardName'), 'Required key "Category[standardName]" is missing from JSON.');
        assert(json.containsKey(r'isFallback'), 'Required key "Category[isFallback]" is missing from JSON.');
        assert(json[r'isFallback'] != null, 'Required key "Category[isFallback]" has a null value in JSON.');
        return true;
      }());

      return Category(
        id: mapValueOfType<String>(json, r'id')!,
        kind: CategoryKind.fromJson(json[r'kind'])!,
        name: mapValueOfType<String>(json, r'name')!,
        hidden: mapValueOfType<bool>(json, r'hidden')!,
        icon: mapValueOfType<String>(json, r'icon'),
        standardName: mapValueOfType<String>(json, r'standardName'),
        isFallback: mapValueOfType<bool>(json, r'isFallback')!,
      );
    }
    return null;
  }

  static List<Category> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Category>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Category.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Category> mapFromJson(dynamic json) {
    final map = <String, Category>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Category.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Category-objects as value to a dart map
  static Map<String, List<Category>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Category>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Category.listFromJson(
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
    'kind',
    'name',
    'hidden',
    'icon',
    'standardName',
    'isFallback',
  };
}
