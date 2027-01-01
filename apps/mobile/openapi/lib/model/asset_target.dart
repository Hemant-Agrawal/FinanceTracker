//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class AssetTarget {
  /// Returns a new [AssetTarget] instance.
  AssetTarget({
    this.accountId,
    this.spaceId,
    this.name,
    this.holder,
  });

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? accountId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? spaceId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? name;

  String? holder;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AssetTarget &&
          other.accountId == accountId &&
          other.spaceId == spaceId &&
          other.name == name &&
          other.holder == holder;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId == null ? 0 : accountId!.hashCode) +
      (spaceId == null ? 0 : spaceId!.hashCode) +
      (name == null ? 0 : name!.hashCode) +
      (holder == null ? 0 : holder!.hashCode);

  @override
  String toString() => 'AssetTarget[accountId=$accountId, spaceId=$spaceId, name=$name, holder=$holder]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    }
    if (this.spaceId != null) {
      json[r'spaceId'] = this.spaceId;
    }
    if (this.name != null) {
      json[r'name'] = this.name;
    }
    if (this.holder != null) {
      json[r'holder'] = this.holder;
    }
    return json;
  }

  /// Returns a new [AssetTarget] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static AssetTarget? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        return true;
      }());

      return AssetTarget(
        accountId: mapValueOfType<String>(json, r'accountId'),
        spaceId: mapValueOfType<String>(json, r'spaceId'),
        name: mapValueOfType<String>(json, r'name'),
        holder: mapValueOfType<String>(json, r'holder'),
      );
    }
    return null;
  }

  static List<AssetTarget> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AssetTarget>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AssetTarget.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, AssetTarget> mapFromJson(dynamic json) {
    final map = <String, AssetTarget>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = AssetTarget.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of AssetTarget-objects as value to a dart map
  static Map<String, List<AssetTarget>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<AssetTarget>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = AssetTarget.listFromJson(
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
