//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum ExpectedKind {
  income._(r'income'),
  bill._(r'bill'),
  subscription._(r'subscription'),
  emi._(r'emi'),
  insurance._(r'insurance'),
  sip._(r'sip'),
  card._(r'card'),
  deposit._(r'deposit'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const ExpectedKind._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [ExpectedKind] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static ExpectedKind? fromJson(dynamic value) => ExpectedKindTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [ExpectedKind]
  /// that were successfully decoded from the passed [JSON][json].
  static List<ExpectedKind> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ExpectedKind>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ExpectedKind.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [ExpectedKind] to String,
/// and [decode] dynamic data back to [ExpectedKind].
class ExpectedKindTypeTransformer {
  factory ExpectedKindTypeTransformer() => _instance ??= const ExpectedKindTypeTransformer._();

  const ExpectedKindTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(ExpectedKind data) => data._value;

  /// Returns the instance of [ExpectedKind] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  ExpectedKind? decode(dynamic data, {bool allowNull = true}) {
    if (data is ExpectedKind) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'income':
          return ExpectedKind.income;
        case r'bill':
          return ExpectedKind.bill;
        case r'subscription':
          return ExpectedKind.subscription;
        case r'emi':
          return ExpectedKind.emi;
        case r'insurance':
          return ExpectedKind.insurance;
        case r'sip':
          return ExpectedKind.sip;
        case r'card':
          return ExpectedKind.card;
        case r'deposit':
          return ExpectedKind.deposit;
        case r'unknown_default_open_api':
          return ExpectedKind.unknownDefaultOpenApi;
        default:
          return ExpectedKind.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static ExpectedKindTypeTransformer? _instance;
}
