//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum AccountKind {
  bank._(r'bank'),
  cash._(r'cash'),
  card._(r'card'),
  investment._(r'investment'),
  loan._(r'loan'),
  other._(r'other'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const AccountKind._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [AccountKind] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static AccountKind? fromJson(dynamic value) => AccountKindTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [AccountKind]
  /// that were successfully decoded from the passed [JSON][json].
  static List<AccountKind> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AccountKind>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AccountKind.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [AccountKind] to String,
/// and [decode] dynamic data back to [AccountKind].
class AccountKindTypeTransformer {
  factory AccountKindTypeTransformer() => _instance ??= const AccountKindTypeTransformer._();

  const AccountKindTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(AccountKind data) => data._value;

  /// Returns the instance of [AccountKind] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  AccountKind? decode(dynamic data, {bool allowNull = true}) {
    if (data is AccountKind) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'bank':
          return AccountKind.bank;
        case r'cash':
          return AccountKind.cash;
        case r'card':
          return AccountKind.card;
        case r'investment':
          return AccountKind.investment;
        case r'loan':
          return AccountKind.loan;
        case r'other':
          return AccountKind.other;
        case r'unknown_default_open_api':
          return AccountKind.unknownDefaultOpenApi;
        default:
          return AccountKind.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static AccountKindTypeTransformer? _instance;
}
