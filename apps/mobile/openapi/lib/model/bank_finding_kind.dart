//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum BankFindingKind {
  charge._(r'charge'),
  double_._(r'double'),
  dearer._(r'dearer'),
  interest._(r'interest'),
  loan._(r'loan'),
  maturity._(r'maturity'),
  reward._(r'reward'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const BankFindingKind._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [BankFindingKind] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static BankFindingKind? fromJson(dynamic value) => BankFindingKindTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [BankFindingKind]
  /// that were successfully decoded from the passed [JSON][json].
  static List<BankFindingKind> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <BankFindingKind>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = BankFindingKind.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [BankFindingKind] to String,
/// and [decode] dynamic data back to [BankFindingKind].
class BankFindingKindTypeTransformer {
  factory BankFindingKindTypeTransformer() => _instance ??= const BankFindingKindTypeTransformer._();

  const BankFindingKindTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(BankFindingKind data) => data._value;

  /// Returns the instance of [BankFindingKind] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  BankFindingKind? decode(dynamic data, {bool allowNull = true}) {
    if (data is BankFindingKind) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'charge':
          return BankFindingKind.charge;
        case r'double':
          return BankFindingKind.double_;
        case r'dearer':
          return BankFindingKind.dearer;
        case r'interest':
          return BankFindingKind.interest;
        case r'loan':
          return BankFindingKind.loan;
        case r'maturity':
          return BankFindingKind.maturity;
        case r'reward':
          return BankFindingKind.reward;
        case r'unknown_default_open_api':
          return BankFindingKind.unknownDefaultOpenApi;
        default:
          return BankFindingKind.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static BankFindingKindTypeTransformer? _instance;
}
