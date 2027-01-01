//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum CardSplit {
  category._(r'category'),
  tag._(r'tag'),
  account._(r'account'),
  space._(r'space'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const CardSplit._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [CardSplit] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static CardSplit? fromJson(dynamic value) => CardSplitTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [CardSplit]
  /// that were successfully decoded from the passed [JSON][json].
  static List<CardSplit> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardSplit>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardSplit.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [CardSplit] to String,
/// and [decode] dynamic data back to [CardSplit].
class CardSplitTypeTransformer {
  factory CardSplitTypeTransformer() => _instance ??= const CardSplitTypeTransformer._();

  const CardSplitTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(CardSplit data) => data._value;

  /// Returns the instance of [CardSplit] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  CardSplit? decode(dynamic data, {bool allowNull = true}) {
    if (data is CardSplit) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'category':
          return CardSplit.category;
        case r'tag':
          return CardSplit.tag;
        case r'account':
          return CardSplit.account;
        case r'space':
          return CardSplit.space;
        case r'unknown_default_open_api':
          return CardSplit.unknownDefaultOpenApi;
        default:
          return CardSplit.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static CardSplitTypeTransformer? _instance;
}
