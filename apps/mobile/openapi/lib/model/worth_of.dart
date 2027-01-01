//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum WorthOf {
  everything._(r'everything'),
  investments._(r'investments'),
  loans._(r'loans'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const WorthOf._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [WorthOf] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static WorthOf? fromJson(dynamic value) => WorthOfTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [WorthOf]
  /// that were successfully decoded from the passed [JSON][json].
  static List<WorthOf> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <WorthOf>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = WorthOf.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [WorthOf] to String,
/// and [decode] dynamic data back to [WorthOf].
class WorthOfTypeTransformer {
  factory WorthOfTypeTransformer() => _instance ??= const WorthOfTypeTransformer._();

  const WorthOfTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(WorthOf data) => data._value;

  /// Returns the instance of [WorthOf] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  WorthOf? decode(dynamic data, {bool allowNull = true}) {
    if (data is WorthOf) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'everything':
          return WorthOf.everything;
        case r'investments':
          return WorthOf.investments;
        case r'loans':
          return WorthOf.loans;
        case r'unknown_default_open_api':
          return WorthOf.unknownDefaultOpenApi;
        default:
          return WorthOf.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static WorthOfTypeTransformer? _instance;
}
