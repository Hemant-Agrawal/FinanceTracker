//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum NewAccountKind {
  bank._(r'bank'),
  cash._(r'cash'),
  card._(r'card'),
  investment._(r'investment'),
  other._(r'other'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const NewAccountKind._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [NewAccountKind] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static NewAccountKind? fromJson(dynamic value) => NewAccountKindTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [NewAccountKind]
  /// that were successfully decoded from the passed [JSON][json].
  static List<NewAccountKind> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NewAccountKind>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NewAccountKind.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [NewAccountKind] to String,
/// and [decode] dynamic data back to [NewAccountKind].
class NewAccountKindTypeTransformer {
  factory NewAccountKindTypeTransformer() => _instance ??= const NewAccountKindTypeTransformer._();

  const NewAccountKindTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(NewAccountKind data) => data._value;

  /// Returns the instance of [NewAccountKind] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  NewAccountKind? decode(dynamic data, {bool allowNull = true}) {
    if (data is NewAccountKind) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'bank':
          return NewAccountKind.bank;
        case r'cash':
          return NewAccountKind.cash;
        case r'card':
          return NewAccountKind.card;
        case r'investment':
          return NewAccountKind.investment;
        case r'other':
          return NewAccountKind.other;
        case r'unknown_default_open_api':
          return NewAccountKind.unknownDefaultOpenApi;
        default:
          return NewAccountKind.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static NewAccountKindTypeTransformer? _instance;
}
