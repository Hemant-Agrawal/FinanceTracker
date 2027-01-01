//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum ApiAccess {
  read._(r'read'),
  write._(r'write'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const ApiAccess._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [ApiAccess] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static ApiAccess? fromJson(dynamic value) => ApiAccessTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [ApiAccess]
  /// that were successfully decoded from the passed [JSON][json].
  static List<ApiAccess> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ApiAccess>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ApiAccess.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [ApiAccess] to String,
/// and [decode] dynamic data back to [ApiAccess].
class ApiAccessTypeTransformer {
  factory ApiAccessTypeTransformer() => _instance ??= const ApiAccessTypeTransformer._();

  const ApiAccessTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(ApiAccess data) => data._value;

  /// Returns the instance of [ApiAccess] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  ApiAccess? decode(dynamic data, {bool allowNull = true}) {
    if (data is ApiAccess) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'read':
          return ApiAccess.read;
        case r'write':
          return ApiAccess.write;
        case r'unknown_default_open_api':
          return ApiAccess.unknownDefaultOpenApi;
        default:
          return ApiAccess.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static ApiAccessTypeTransformer? _instance;
}
