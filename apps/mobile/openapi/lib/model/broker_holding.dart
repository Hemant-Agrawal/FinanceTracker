//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class BrokerHolding {
  /// Returns a new [BrokerHolding] instance.
  BrokerHolding({
    required this.isin,
    required this.symbol,
    required this.units,
    required this.cost,
    required this.price,
  });

  String isin;

  String symbol;

  /// In ten-thousandths, so 105000 is 10.5.
  int units;

  /// Empty when the broker does not say.
  int? cost;

  /// Rupees in ten-thousandths, so 1505000 is ₹150.50.
  int? price;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BrokerHolding &&
          other.isin == isin &&
          other.symbol == symbol &&
          other.units == units &&
          other.cost == cost &&
          other.price == price;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (isin.hashCode) +
      (symbol.hashCode) +
      (units.hashCode) +
      (cost == null ? 0 : cost!.hashCode) +
      (price == null ? 0 : price!.hashCode);

  @override
  String toString() => 'BrokerHolding[isin=$isin, symbol=$symbol, units=$units, cost=$cost, price=$price]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'isin'] = this.isin;

    json[r'symbol'] = this.symbol;

    json[r'units'] = this.units;
    if (this.cost != null) {
      json[r'cost'] = this.cost;
    } else {
      json[r'cost'] = null;
    }
    if (this.price != null) {
      json[r'price'] = this.price;
    } else {
      json[r'price'] = null;
    }
    return json;
  }

  /// Returns a new [BrokerHolding] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static BrokerHolding? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'isin'), 'Required key "BrokerHolding[isin]" is missing from JSON.');
        assert(json[r'isin'] != null, 'Required key "BrokerHolding[isin]" has a null value in JSON.');
        assert(json.containsKey(r'symbol'), 'Required key "BrokerHolding[symbol]" is missing from JSON.');
        assert(json[r'symbol'] != null, 'Required key "BrokerHolding[symbol]" has a null value in JSON.');
        assert(json.containsKey(r'units'), 'Required key "BrokerHolding[units]" is missing from JSON.');
        assert(json[r'units'] != null, 'Required key "BrokerHolding[units]" has a null value in JSON.');
        assert(json.containsKey(r'cost'), 'Required key "BrokerHolding[cost]" is missing from JSON.');
        assert(json.containsKey(r'price'), 'Required key "BrokerHolding[price]" is missing from JSON.');
        return true;
      }());

      return BrokerHolding(
        isin: mapValueOfType<String>(json, r'isin')!,
        symbol: mapValueOfType<String>(json, r'symbol')!,
        units: mapValueOfType<int>(json, r'units')!,
        cost: mapValueOfType<int>(json, r'cost'),
        price: mapValueOfType<int>(json, r'price'),
      );
    }
    return null;
  }

  static List<BrokerHolding> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <BrokerHolding>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = BrokerHolding.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, BrokerHolding> mapFromJson(dynamic json) {
    final map = <String, BrokerHolding>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = BrokerHolding.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of BrokerHolding-objects as value to a dart map
  static Map<String, List<BrokerHolding>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<BrokerHolding>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = BrokerHolding.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'isin',
    'symbol',
    'units',
    'cost',
    'price',
  };
}
