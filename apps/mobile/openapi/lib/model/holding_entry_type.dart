//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum HoldingEntryType {
  opening._(r'opening'),
  buy._(r'buy'),
  sip._(r'sip'),
  switchIn._(r'switch_in'),
  reinvest._(r'reinvest'),
  bonus._(r'bonus'),
  split._(r'split'),
  sell._(r'sell'),
  switchOut._(r'switch_out'),
  reversal._(r'reversal'),
  payout._(r'payout'),
  charge._(r'charge'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const HoldingEntryType._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [HoldingEntryType] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static HoldingEntryType? fromJson(dynamic value) => HoldingEntryTypeTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [HoldingEntryType]
  /// that were successfully decoded from the passed [JSON][json].
  static List<HoldingEntryType> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HoldingEntryType>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HoldingEntryType.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [HoldingEntryType] to String,
/// and [decode] dynamic data back to [HoldingEntryType].
class HoldingEntryTypeTypeTransformer {
  factory HoldingEntryTypeTypeTransformer() => _instance ??= const HoldingEntryTypeTypeTransformer._();

  const HoldingEntryTypeTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(HoldingEntryType data) => data._value;

  /// Returns the instance of [HoldingEntryType] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  HoldingEntryType? decode(dynamic data, {bool allowNull = true}) {
    if (data is HoldingEntryType) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'opening':
          return HoldingEntryType.opening;
        case r'buy':
          return HoldingEntryType.buy;
        case r'sip':
          return HoldingEntryType.sip;
        case r'switch_in':
          return HoldingEntryType.switchIn;
        case r'reinvest':
          return HoldingEntryType.reinvest;
        case r'bonus':
          return HoldingEntryType.bonus;
        case r'split':
          return HoldingEntryType.split;
        case r'sell':
          return HoldingEntryType.sell;
        case r'switch_out':
          return HoldingEntryType.switchOut;
        case r'reversal':
          return HoldingEntryType.reversal;
        case r'payout':
          return HoldingEntryType.payout;
        case r'charge':
          return HoldingEntryType.charge;
        case r'unknown_default_open_api':
          return HoldingEntryType.unknownDefaultOpenApi;
        default:
          return HoldingEntryType.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static HoldingEntryTypeTypeTransformer? _instance;
}
