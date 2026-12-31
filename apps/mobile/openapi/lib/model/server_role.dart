//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum ServerRole {
  admin._(r'admin'),
  member._(r'member'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const ServerRole._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [ServerRole] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static ServerRole? fromJson(dynamic value) => ServerRoleTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [ServerRole]
  /// that were successfully decoded from the passed [JSON][json].
  static List<ServerRole> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ServerRole>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ServerRole.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [ServerRole] to String,
/// and [decode] dynamic data back to [ServerRole].
class ServerRoleTypeTransformer {
  factory ServerRoleTypeTransformer() => _instance ??= const ServerRoleTypeTransformer._();

  const ServerRoleTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(ServerRole data) => data._value;

  /// Returns the instance of [ServerRole] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  ServerRole? decode(dynamic data, {bool allowNull = true}) {
    if (data is ServerRole) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'admin':
          return ServerRole.admin;
        case r'member':
          return ServerRole.member;
        case r'unknown_default_open_api':
          return ServerRole.unknownDefaultOpenApi;
        default:
          return ServerRole.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static ServerRoleTypeTransformer? _instance;
}
