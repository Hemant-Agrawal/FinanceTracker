//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum SpaceRole {
  owner._(r'owner'),
  editor._(r'editor'),
  viewer._(r'viewer'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const SpaceRole._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [SpaceRole] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static SpaceRole? fromJson(dynamic value) => SpaceRoleTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [SpaceRole]
  /// that were successfully decoded from the passed [JSON][json].
  static List<SpaceRole> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SpaceRole>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SpaceRole.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [SpaceRole] to String,
/// and [decode] dynamic data back to [SpaceRole].
class SpaceRoleTypeTransformer {
  factory SpaceRoleTypeTransformer() => _instance ??= const SpaceRoleTypeTransformer._();

  const SpaceRoleTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(SpaceRole data) => data._value;

  /// Returns the instance of [SpaceRole] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  SpaceRole? decode(dynamic data, {bool allowNull = true}) {
    if (data is SpaceRole) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'owner':
          return SpaceRole.owner;
        case r'editor':
          return SpaceRole.editor;
        case r'viewer':
          return SpaceRole.viewer;
        case r'unknown_default_open_api':
          return SpaceRole.unknownDefaultOpenApi;
        default:
          return SpaceRole.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static SpaceRoleTypeTransformer? _instance;
}
