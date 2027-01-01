//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum NetWorthKey {
  cash._(r'cash'),
  funds._(r'funds'),
  stocks._(r'stocks'),
  fixed._(r'fixed'),
  retirement._(r'retirement'),
  property._(r'property'),
  gold._(r'gold'),
  vehicles._(r'vehicles'),
  lent._(r'lent'),
  other._(r'other'),
  loans._(r'loans'),
  cards._(r'cards'),
  friends._(r'friends'),
  overdrawn._(r'overdrawn'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const NetWorthKey._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [NetWorthKey] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static NetWorthKey? fromJson(dynamic value) => NetWorthKeyTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [NetWorthKey]
  /// that were successfully decoded from the passed [JSON][json].
  static List<NetWorthKey> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NetWorthKey>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NetWorthKey.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [NetWorthKey] to String,
/// and [decode] dynamic data back to [NetWorthKey].
class NetWorthKeyTypeTransformer {
  factory NetWorthKeyTypeTransformer() => _instance ??= const NetWorthKeyTypeTransformer._();

  const NetWorthKeyTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(NetWorthKey data) => data._value;

  /// Returns the instance of [NetWorthKey] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  NetWorthKey? decode(dynamic data, {bool allowNull = true}) {
    if (data is NetWorthKey) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'cash':
          return NetWorthKey.cash;
        case r'funds':
          return NetWorthKey.funds;
        case r'stocks':
          return NetWorthKey.stocks;
        case r'fixed':
          return NetWorthKey.fixed;
        case r'retirement':
          return NetWorthKey.retirement;
        case r'property':
          return NetWorthKey.property;
        case r'gold':
          return NetWorthKey.gold;
        case r'vehicles':
          return NetWorthKey.vehicles;
        case r'lent':
          return NetWorthKey.lent;
        case r'other':
          return NetWorthKey.other;
        case r'loans':
          return NetWorthKey.loans;
        case r'cards':
          return NetWorthKey.cards;
        case r'friends':
          return NetWorthKey.friends;
        case r'overdrawn':
          return NetWorthKey.overdrawn;
        case r'unknown_default_open_api':
          return NetWorthKey.unknownDefaultOpenApi;
        default:
          return NetWorthKey.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static NetWorthKeyTypeTransformer? _instance;
}
