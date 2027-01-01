//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum ChartRange {
  n1d._(r'1d'),
  n1w._(r'1w'),
  n1m._(r'1m'),
  n6m._(r'6m'),
  n1y._(r'1y'),
  n5y._(r'5y'),
  all._(r'all'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const ChartRange._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [ChartRange] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static ChartRange? fromJson(dynamic value) => ChartRangeTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [ChartRange]
  /// that were successfully decoded from the passed [JSON][json].
  static List<ChartRange> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ChartRange>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ChartRange.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [ChartRange] to String,
/// and [decode] dynamic data back to [ChartRange].
class ChartRangeTypeTransformer {
  factory ChartRangeTypeTransformer() => _instance ??= const ChartRangeTypeTransformer._();

  const ChartRangeTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(ChartRange data) => data._value;

  /// Returns the instance of [ChartRange] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  ChartRange? decode(dynamic data, {bool allowNull = true}) {
    if (data is ChartRange) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'1d':
          return ChartRange.n1d;
        case r'1w':
          return ChartRange.n1w;
        case r'1m':
          return ChartRange.n1m;
        case r'6m':
          return ChartRange.n6m;
        case r'1y':
          return ChartRange.n1y;
        case r'5y':
          return ChartRange.n5y;
        case r'all':
          return ChartRange.all;
        case r'unknown_default_open_api':
          return ChartRange.unknownDefaultOpenApi;
        default:
          return ChartRange.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static ChartRangeTypeTransformer? _instance;
}
