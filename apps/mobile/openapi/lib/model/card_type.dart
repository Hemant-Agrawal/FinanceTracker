//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum CardType {
  debit._(r'debit'),
  credit._(r'credit'),
  prepaid._(r'prepaid'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const CardType._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [CardType] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static CardType? fromJson(dynamic value) => CardTypeTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [CardType]
  /// that were successfully decoded from the passed [JSON][json].
  static List<CardType> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardType>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardType.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [CardType] to String,
/// and [decode] dynamic data back to [CardType].
class CardTypeTypeTransformer {
  factory CardTypeTypeTransformer() => _instance ??= const CardTypeTypeTransformer._();

  const CardTypeTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(CardType data) => data._value;

  /// Returns the instance of [CardType] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  CardType? decode(dynamic data, {bool allowNull = true}) {
    if (data is CardType) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'debit':
          return CardType.debit;
        case r'credit':
          return CardType.credit;
        case r'prepaid':
          return CardType.prepaid;
        case r'unknown_default_open_api':
          return CardType.unknownDefaultOpenApi;
        default:
          return CardType.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static CardTypeTypeTransformer? _instance;
}
