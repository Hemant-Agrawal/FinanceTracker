//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum DashboardSpacing {
  close._(r'close'),
  normal._(r'normal'),
  roomy._(r'roomy'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const DashboardSpacing._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [DashboardSpacing] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static DashboardSpacing? fromJson(dynamic value) => DashboardSpacingTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [DashboardSpacing]
  /// that were successfully decoded from the passed [JSON][json].
  static List<DashboardSpacing> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DashboardSpacing>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DashboardSpacing.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [DashboardSpacing] to String,
/// and [decode] dynamic data back to [DashboardSpacing].
class DashboardSpacingTypeTransformer {
  factory DashboardSpacingTypeTransformer() => _instance ??= const DashboardSpacingTypeTransformer._();

  const DashboardSpacingTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(DashboardSpacing data) => data._value;

  /// Returns the instance of [DashboardSpacing] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  DashboardSpacing? decode(dynamic data, {bool allowNull = true}) {
    if (data is DashboardSpacing) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'close':
          return DashboardSpacing.close;
        case r'normal':
          return DashboardSpacing.normal;
        case r'roomy':
          return DashboardSpacing.roomy;
        case r'unknown_default_open_api':
          return DashboardSpacing.unknownDefaultOpenApi;
        default:
          return DashboardSpacing.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static DashboardSpacingTypeTransformer? _instance;
}
