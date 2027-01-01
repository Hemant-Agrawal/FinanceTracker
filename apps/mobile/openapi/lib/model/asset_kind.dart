//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum AssetKind {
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
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const AssetKind._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [AssetKind] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static AssetKind? fromJson(dynamic value) => AssetKindTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [AssetKind]
  /// that were successfully decoded from the passed [JSON][json].
  static List<AssetKind> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AssetKind>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AssetKind.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [AssetKind] to String,
/// and [decode] dynamic data back to [AssetKind].
class AssetKindTypeTransformer {
  factory AssetKindTypeTransformer() => _instance ??= const AssetKindTypeTransformer._();

  const AssetKindTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(AssetKind data) => data._value;

  /// Returns the instance of [AssetKind] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  AssetKind? decode(dynamic data, {bool allowNull = true}) {
    if (data is AssetKind) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'fd':
          return AssetKind.fd;
        case r'rd':
          return AssetKind.rd;
        case r'bonds':
          return AssetKind.bonds;
        case r'ppf':
          return AssetKind.ppf;
        case r'epf':
          return AssetKind.epf;
        case r'nps':
          return AssetKind.nps;
        case r'property':
          return AssetKind.property;
        case r'gold':
          return AssetKind.gold;
        case r'vehicle':
          return AssetKind.vehicle;
        case r'insurance':
          return AssetKind.insurance;
        case r'crypto':
          return AssetKind.crypto;
        case r'foreign':
          return AssetKind.foreign;
        case r'lent':
          return AssetKind.lent;
        case r'other':
          return AssetKind.other;
        case r'home_loan':
          return AssetKind.homeLoan;
        case r'car_loan':
          return AssetKind.carLoan;
        case r'personal_loan':
          return AssetKind.personalLoan;
        case r'education_loan':
          return AssetKind.educationLoan;
        case r'gold_loan':
          return AssetKind.goldLoan;
        case r'other_loan':
          return AssetKind.otherLoan;
        case r'unknown_default_open_api':
          return AssetKind.unknownDefaultOpenApi;
        default:
          return AssetKind.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static AssetKindTypeTransformer? _instance;
}
