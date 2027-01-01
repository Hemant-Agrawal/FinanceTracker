//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum CurrencyCode {
  INR._(r'INR'),
  USD._(r'USD'),
  EUR._(r'EUR'),
  GBP._(r'GBP'),
  AED._(r'AED'),
  SGD._(r'SGD'),
  AUD._(r'AUD'),
  BHD._(r'BHD'),
  CAD._(r'CAD'),
  CHF._(r'CHF'),
  CNY._(r'CNY'),
  HKD._(r'HKD'),
  IDR._(r'IDR'),
  JPY._(r'JPY'),
  KRW._(r'KRW'),
  KWD._(r'KWD'),
  LKR._(r'LKR'),
  MYR._(r'MYR'),
  NPR._(r'NPR'),
  NZD._(r'NZD'),
  OMR._(r'OMR'),
  QAR._(r'QAR'),
  SAR._(r'SAR'),
  SEK._(r'SEK'),
  THB._(r'THB'),
  VND._(r'VND'),
  ZAR._(r'ZAR'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const CurrencyCode._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [CurrencyCode] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static CurrencyCode? fromJson(dynamic value) => CurrencyCodeTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [CurrencyCode]
  /// that were successfully decoded from the passed [JSON][json].
  static List<CurrencyCode> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CurrencyCode>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CurrencyCode.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [CurrencyCode] to String,
/// and [decode] dynamic data back to [CurrencyCode].
class CurrencyCodeTypeTransformer {
  factory CurrencyCodeTypeTransformer() => _instance ??= const CurrencyCodeTypeTransformer._();

  const CurrencyCodeTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(CurrencyCode data) => data._value;

  /// Returns the instance of [CurrencyCode] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  CurrencyCode? decode(dynamic data, {bool allowNull = true}) {
    if (data is CurrencyCode) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'INR':
          return CurrencyCode.INR;
        case r'USD':
          return CurrencyCode.USD;
        case r'EUR':
          return CurrencyCode.EUR;
        case r'GBP':
          return CurrencyCode.GBP;
        case r'AED':
          return CurrencyCode.AED;
        case r'SGD':
          return CurrencyCode.SGD;
        case r'AUD':
          return CurrencyCode.AUD;
        case r'BHD':
          return CurrencyCode.BHD;
        case r'CAD':
          return CurrencyCode.CAD;
        case r'CHF':
          return CurrencyCode.CHF;
        case r'CNY':
          return CurrencyCode.CNY;
        case r'HKD':
          return CurrencyCode.HKD;
        case r'IDR':
          return CurrencyCode.IDR;
        case r'JPY':
          return CurrencyCode.JPY;
        case r'KRW':
          return CurrencyCode.KRW;
        case r'KWD':
          return CurrencyCode.KWD;
        case r'LKR':
          return CurrencyCode.LKR;
        case r'MYR':
          return CurrencyCode.MYR;
        case r'NPR':
          return CurrencyCode.NPR;
        case r'NZD':
          return CurrencyCode.NZD;
        case r'OMR':
          return CurrencyCode.OMR;
        case r'QAR':
          return CurrencyCode.QAR;
        case r'SAR':
          return CurrencyCode.SAR;
        case r'SEK':
          return CurrencyCode.SEK;
        case r'THB':
          return CurrencyCode.THB;
        case r'VND':
          return CurrencyCode.VND;
        case r'ZAR':
          return CurrencyCode.ZAR;
        case r'unknown_default_open_api':
          return CurrencyCode.unknownDefaultOpenApi;
        default:
          return CurrencyCode.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static CurrencyCodeTypeTransformer? _instance;
}
