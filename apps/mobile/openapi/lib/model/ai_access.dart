//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum AiAccess {
  read._(r'read'),
  propose._(r'propose'),
  mixed._(r'mixed'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const AiAccess._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [AiAccess] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static AiAccess? fromJson(dynamic value) => AiAccessTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [AiAccess]
  /// that were successfully decoded from the passed [JSON][json].
  static List<AiAccess> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AiAccess>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AiAccess.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [AiAccess] to String,
/// and [decode] dynamic data back to [AiAccess].
class AiAccessTypeTransformer {
  factory AiAccessTypeTransformer() => _instance ??= const AiAccessTypeTransformer._();

  const AiAccessTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(AiAccess data) => data._value;

  /// Returns the instance of [AiAccess] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  AiAccess? decode(dynamic data, {bool allowNull = true}) {
    if (data is AiAccess) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'read':
          return AiAccess.read;
        case r'propose':
          return AiAccess.propose;
        case r'mixed':
          return AiAccess.mixed;
        case r'unknown_default_open_api':
          return AiAccess.unknownDefaultOpenApi;
        default:
          return AiAccess.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static AiAccessTypeTransformer? _instance;
}
