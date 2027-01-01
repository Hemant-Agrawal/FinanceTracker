//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum NewWalletKind {
  bank._(r'bank'),
  cash._(r'cash'),
  card._(r'card'),
  other._(r'other'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const NewWalletKind._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [NewWalletKind] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static NewWalletKind? fromJson(dynamic value) => NewWalletKindTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [NewWalletKind]
  /// that were successfully decoded from the passed [JSON][json].
  static List<NewWalletKind> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NewWalletKind>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NewWalletKind.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [NewWalletKind] to String,
/// and [decode] dynamic data back to [NewWalletKind].
class NewWalletKindTypeTransformer {
  factory NewWalletKindTypeTransformer() => _instance ??= const NewWalletKindTypeTransformer._();

  const NewWalletKindTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(NewWalletKind data) => data._value;

  /// Returns the instance of [NewWalletKind] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  NewWalletKind? decode(dynamic data, {bool allowNull = true}) {
    if (data is NewWalletKind) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'bank':
          return NewWalletKind.bank;
        case r'cash':
          return NewWalletKind.cash;
        case r'card':
          return NewWalletKind.card;
        case r'other':
          return NewWalletKind.other;
        case r'unknown_default_open_api':
          return NewWalletKind.unknownDefaultOpenApi;
        default:
          return NewWalletKind.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static NewWalletKindTypeTransformer? _instance;
}
