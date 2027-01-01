//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum CardLook {
  number._(r'number'),
  bars._(r'bars'),
  columns._(r'columns'),
  line._(r'line'),
  area._(r'area'),
  donut._(r'donut'),
  table._(r'table'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const CardLook._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [CardLook] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static CardLook? fromJson(dynamic value) => CardLookTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [CardLook]
  /// that were successfully decoded from the passed [JSON][json].
  static List<CardLook> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardLook>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardLook.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [CardLook] to String,
/// and [decode] dynamic data back to [CardLook].
class CardLookTypeTransformer {
  factory CardLookTypeTransformer() => _instance ??= const CardLookTypeTransformer._();

  const CardLookTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(CardLook data) => data._value;

  /// Returns the instance of [CardLook] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  CardLook? decode(dynamic data, {bool allowNull = true}) {
    if (data is CardLook) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'number':
          return CardLook.number;
        case r'bars':
          return CardLook.bars;
        case r'columns':
          return CardLook.columns;
        case r'line':
          return CardLook.line;
        case r'area':
          return CardLook.area;
        case r'donut':
          return CardLook.donut;
        case r'table':
          return CardLook.table;
        case r'unknown_default_open_api':
          return CardLook.unknownDefaultOpenApi;
        default:
          return CardLook.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static CardLookTypeTransformer? _instance;
}
