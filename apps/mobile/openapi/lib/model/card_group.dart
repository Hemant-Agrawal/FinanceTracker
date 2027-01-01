//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum CardGroup {
  none._(r'none'),
  category._(r'category'),
  tag._(r'tag'),
  payee._(r'payee'),
  account._(r'account'),
  space._(r'space'),
  day._(r'day'),
  week._(r'week'),
  month._(r'month'),
  weekday._(r'weekday'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const CardGroup._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [CardGroup] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static CardGroup? fromJson(dynamic value) => CardGroupTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [CardGroup]
  /// that were successfully decoded from the passed [JSON][json].
  static List<CardGroup> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardGroup>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardGroup.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [CardGroup] to String,
/// and [decode] dynamic data back to [CardGroup].
class CardGroupTypeTransformer {
  factory CardGroupTypeTransformer() => _instance ??= const CardGroupTypeTransformer._();

  const CardGroupTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(CardGroup data) => data._value;

  /// Returns the instance of [CardGroup] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  CardGroup? decode(dynamic data, {bool allowNull = true}) {
    if (data is CardGroup) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'none':
          return CardGroup.none;
        case r'category':
          return CardGroup.category;
        case r'tag':
          return CardGroup.tag;
        case r'payee':
          return CardGroup.payee;
        case r'account':
          return CardGroup.account;
        case r'space':
          return CardGroup.space;
        case r'day':
          return CardGroup.day;
        case r'week':
          return CardGroup.week;
        case r'month':
          return CardGroup.month;
        case r'weekday':
          return CardGroup.weekday;
        case r'unknown_default_open_api':
          return CardGroup.unknownDefaultOpenApi;
        default:
          return CardGroup.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static CardGroupTypeTransformer? _instance;
}
