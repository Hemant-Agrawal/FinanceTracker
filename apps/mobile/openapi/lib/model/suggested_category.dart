//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SuggestedCategory {
  /// Returns a new [SuggestedCategory] instance.
  SuggestedCategory({
    required this.category,
  });

  String? category;

  @override
  bool operator ==(Object other) => identical(this, other) || other is SuggestedCategory && other.category == category;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (category == null ? 0 : category!.hashCode);

  @override
  String toString() => 'SuggestedCategory[category=$category]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.category != null) {
      json[r'category'] = this.category;
    } else {
      json[r'category'] = null;
    }
    return json;
  }

  /// Returns a new [SuggestedCategory] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SuggestedCategory? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'category'), 'Required key "SuggestedCategory[category]" is missing from JSON.');
        return true;
      }());

      return SuggestedCategory(
        category: mapValueOfType<String>(json, r'category'),
      );
    }
    return null;
  }

  static List<SuggestedCategory> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SuggestedCategory>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SuggestedCategory.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SuggestedCategory> mapFromJson(dynamic json) {
    final map = <String, SuggestedCategory>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SuggestedCategory.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SuggestedCategory-objects as value to a dart map
  static Map<String, List<SuggestedCategory>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SuggestedCategory>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SuggestedCategory.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'category',
  };
}
