//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum CardMeasure {
  spent._(r'spent'),
  received._(r'received'),
  kept._(r'kept'),
  count._(r'count'),
  average._(r'average'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const CardMeasure._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [CardMeasure] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static CardMeasure? fromJson(dynamic value) => CardMeasureTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [CardMeasure]
  /// that were successfully decoded from the passed [JSON][json].
  static List<CardMeasure> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardMeasure>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardMeasure.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [CardMeasure] to String,
/// and [decode] dynamic data back to [CardMeasure].
class CardMeasureTypeTransformer {
  factory CardMeasureTypeTransformer() => _instance ??= const CardMeasureTypeTransformer._();

  const CardMeasureTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(CardMeasure data) => data._value;

  /// Returns the instance of [CardMeasure] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  CardMeasure? decode(dynamic data, {bool allowNull = true}) {
    if (data is CardMeasure) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'spent':
          return CardMeasure.spent;
        case r'received':
          return CardMeasure.received;
        case r'kept':
          return CardMeasure.kept;
        case r'count':
          return CardMeasure.count;
        case r'average':
          return CardMeasure.average;
        case r'unknown_default_open_api':
          return CardMeasure.unknownDefaultOpenApi;
        default:
          return CardMeasure.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static CardMeasureTypeTransformer? _instance;
}
