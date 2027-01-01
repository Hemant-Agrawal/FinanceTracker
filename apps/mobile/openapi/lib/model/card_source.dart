//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum CardSource {
  entries._(r'entries'),
  netWorth._(r'net_worth'),
  text._(r'text'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const CardSource._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [CardSource] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static CardSource? fromJson(dynamic value) => CardSourceTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [CardSource]
  /// that were successfully decoded from the passed [JSON][json].
  static List<CardSource> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardSource>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardSource.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [CardSource] to String,
/// and [decode] dynamic data back to [CardSource].
class CardSourceTypeTransformer {
  factory CardSourceTypeTransformer() => _instance ??= const CardSourceTypeTransformer._();

  const CardSourceTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(CardSource data) => data._value;

  /// Returns the instance of [CardSource] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  CardSource? decode(dynamic data, {bool allowNull = true}) {
    if (data is CardSource) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'entries':
          return CardSource.entries;
        case r'net_worth':
          return CardSource.netWorth;
        case r'text':
          return CardSource.text;
        case r'unknown_default_open_api':
          return CardSource.unknownDefaultOpenApi;
        default:
          return CardSource.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static CardSourceTypeTransformer? _instance;
}
