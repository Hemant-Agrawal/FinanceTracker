//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum AccountHolds {
  fund._(r'fund'),
  stock._(r'stock'),
  fd._(r'fd'),
  rd._(r'rd'),
  bonds._(r'bonds'),
  ppf._(r'ppf'),
  epf._(r'epf'),
  nps._(r'nps'),
  property._(r'property'),
  gold._(r'gold'),
  vehicle._(r'vehicle'),
  insurance._(r'insurance'),
  crypto._(r'crypto'),
  foreign._(r'foreign'),
  lent._(r'lent'),
  other._(r'other'),
  homeLoan._(r'home_loan'),
  carLoan._(r'car_loan'),
  personalLoan._(r'personal_loan'),
  educationLoan._(r'education_loan'),
  goldLoan._(r'gold_loan'),
  otherLoan._(r'other_loan'),
  split._(r'split'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const AccountHolds._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [AccountHolds] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static AccountHolds? fromJson(dynamic value) => AccountHoldsTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [AccountHolds]
  /// that were successfully decoded from the passed [JSON][json].
  static List<AccountHolds> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AccountHolds>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AccountHolds.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [AccountHolds] to String,
/// and [decode] dynamic data back to [AccountHolds].
class AccountHoldsTypeTransformer {
  factory AccountHoldsTypeTransformer() => _instance ??= const AccountHoldsTypeTransformer._();

  const AccountHoldsTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(AccountHolds data) => data._value;

  /// Returns the instance of [AccountHolds] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  AccountHolds? decode(dynamic data, {bool allowNull = true}) {
    if (data is AccountHolds) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'fund':
          return AccountHolds.fund;
        case r'stock':
          return AccountHolds.stock;
        case r'fd':
          return AccountHolds.fd;
        case r'rd':
          return AccountHolds.rd;
        case r'bonds':
          return AccountHolds.bonds;
        case r'ppf':
          return AccountHolds.ppf;
        case r'epf':
          return AccountHolds.epf;
        case r'nps':
          return AccountHolds.nps;
        case r'property':
          return AccountHolds.property;
        case r'gold':
          return AccountHolds.gold;
        case r'vehicle':
          return AccountHolds.vehicle;
        case r'insurance':
          return AccountHolds.insurance;
        case r'crypto':
          return AccountHolds.crypto;
        case r'foreign':
          return AccountHolds.foreign;
        case r'lent':
          return AccountHolds.lent;
        case r'other':
          return AccountHolds.other;
        case r'home_loan':
          return AccountHolds.homeLoan;
        case r'car_loan':
          return AccountHolds.carLoan;
        case r'personal_loan':
          return AccountHolds.personalLoan;
        case r'education_loan':
          return AccountHolds.educationLoan;
        case r'gold_loan':
          return AccountHolds.goldLoan;
        case r'other_loan':
          return AccountHolds.otherLoan;
        case r'split':
          return AccountHolds.split;
        case r'unknown_default_open_api':
          return AccountHolds.unknownDefaultOpenApi;
        default:
          return AccountHolds.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static AccountHoldsTypeTransformer? _instance;
}
