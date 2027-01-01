//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum CardGoalPeriod {
  month._(r'month'),
  quarter._(r'quarter'),
  year._(r'year'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const CardGoalPeriod._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [CardGoalPeriod] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static CardGoalPeriod? fromJson(dynamic value) => CardGoalPeriodTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [CardGoalPeriod]
  /// that were successfully decoded from the passed [JSON][json].
  static List<CardGoalPeriod> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardGoalPeriod>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardGoalPeriod.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [CardGoalPeriod] to String,
/// and [decode] dynamic data back to [CardGoalPeriod].
class CardGoalPeriodTypeTransformer {
  factory CardGoalPeriodTypeTransformer() => _instance ??= const CardGoalPeriodTypeTransformer._();

  const CardGoalPeriodTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(CardGoalPeriod data) => data._value;

  /// Returns the instance of [CardGoalPeriod] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  CardGoalPeriod? decode(dynamic data, {bool allowNull = true}) {
    if (data is CardGoalPeriod) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'month':
          return CardGoalPeriod.month;
        case r'quarter':
          return CardGoalPeriod.quarter;
        case r'year':
          return CardGoalPeriod.year;
        case r'unknown_default_open_api':
          return CardGoalPeriod.unknownDefaultOpenApi;
        default:
          return CardGoalPeriod.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static CardGoalPeriodTypeTransformer? _instance;
}
