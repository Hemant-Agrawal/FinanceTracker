//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum Broker {
  zerodha._(r'zerodha'),
  upstox._(r'upstox'),
  groww._(r'groww'),
  indmoney._(r'indmoney'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const Broker._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [Broker] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static Broker? fromJson(dynamic value) => BrokerTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [Broker]
  /// that were successfully decoded from the passed [JSON][json].
  static List<Broker> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Broker>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Broker.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [Broker] to String,
/// and [decode] dynamic data back to [Broker].
class BrokerTypeTransformer {
  factory BrokerTypeTransformer() => _instance ??= const BrokerTypeTransformer._();

  const BrokerTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(Broker data) => data._value;

  /// Returns the instance of [Broker] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  Broker? decode(dynamic data, {bool allowNull = true}) {
    if (data is Broker) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'zerodha':
          return Broker.zerodha;
        case r'upstox':
          return Broker.upstox;
        case r'groww':
          return Broker.groww;
        case r'indmoney':
          return Broker.indmoney;
        case r'unknown_default_open_api':
          return Broker.unknownDefaultOpenApi;
        default:
          return Broker.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static BrokerTypeTransformer? _instance;
}
