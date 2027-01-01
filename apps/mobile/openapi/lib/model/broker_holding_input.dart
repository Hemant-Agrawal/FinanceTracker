//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class BrokerHoldingInput {
  /// Returns a new [BrokerHoldingInput] instance.
  BrokerHoldingInput({
    required this.isin,
    required this.symbol,
    required this.units,
    required this.cost,
    required this.price,
  });

  String isin;

  String symbol;

  /// Minimum value: 0
  /// Maximum value: 10000000000000
  int units;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int? cost;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int? price;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BrokerHoldingInput &&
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
  String toString() => 'BrokerHoldingInput[isin=$isin, symbol=$symbol, units=$units, cost=$cost, price=$price]';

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

  /// Returns a new [BrokerHoldingInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static BrokerHoldingInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'isin'), 'Required key "BrokerHoldingInput[isin]" is missing from JSON.');
        assert(json[r'isin'] != null, 'Required key "BrokerHoldingInput[isin]" has a null value in JSON.');
        assert(json.containsKey(r'symbol'), 'Required key "BrokerHoldingInput[symbol]" is missing from JSON.');
        assert(json[r'symbol'] != null, 'Required key "BrokerHoldingInput[symbol]" has a null value in JSON.');
        assert(json.containsKey(r'units'), 'Required key "BrokerHoldingInput[units]" is missing from JSON.');
        assert(json[r'units'] != null, 'Required key "BrokerHoldingInput[units]" has a null value in JSON.');
        assert(json.containsKey(r'cost'), 'Required key "BrokerHoldingInput[cost]" is missing from JSON.');
        assert(json.containsKey(r'price'), 'Required key "BrokerHoldingInput[price]" is missing from JSON.');
        return true;
      }());

      return BrokerHoldingInput(
        isin: mapValueOfType<String>(json, r'isin')!,
        symbol: mapValueOfType<String>(json, r'symbol')!,
        units: mapValueOfType<int>(json, r'units')!,
        cost: mapValueOfType<int>(json, r'cost'),
        price: mapValueOfType<int>(json, r'price'),
      );
    }
    return null;
  }

  static List<BrokerHoldingInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <BrokerHoldingInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = BrokerHoldingInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, BrokerHoldingInput> mapFromJson(dynamic json) {
    final map = <String, BrokerHoldingInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = BrokerHoldingInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of BrokerHoldingInput-objects as value to a dart map
  static Map<String, List<BrokerHoldingInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<BrokerHoldingInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = BrokerHoldingInput.listFromJson(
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
