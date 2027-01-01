//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TradeMapping {
  /// Returns a new [TradeMapping] instance.
  TradeMapping({
    required this.headerLine,
    required this.date,
    required this.dateOrder,
    required this.symbol,
    required this.isin,
    required this.side,
    required this.quantity,
    required this.price,
    required this.amount,
    required this.charges,
    required this.tradeId,
  });

  /// Minimum value: 0
  /// Maximum value: 1000
  int headerLine;

  /// Minimum value: 0
  /// Maximum value: 200
  int date;

  DateOrder dateOrder;

  /// Minimum value: 0
  /// Maximum value: 200
  int symbol;

  /// Minimum value: 0
  /// Maximum value: 200
  int? isin;

  /// Minimum value: 0
  /// Maximum value: 200
  int? side;

  /// Minimum value: 0
  /// Maximum value: 200
  int quantity;

  /// Minimum value: 0
  /// Maximum value: 200
  int? price;

  /// Minimum value: 0
  /// Maximum value: 200
  int? amount;

  /// Minimum value: 0
  /// Maximum value: 200
  int? charges;

  /// Minimum value: 0
  /// Maximum value: 200
  int? tradeId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TradeMapping &&
          other.headerLine == headerLine &&
          other.date == date &&
          other.dateOrder == dateOrder &&
          other.symbol == symbol &&
          other.isin == isin &&
          other.side == side &&
          other.quantity == quantity &&
          other.price == price &&
          other.amount == amount &&
          other.charges == charges &&
          other.tradeId == tradeId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (headerLine.hashCode) +
      (date.hashCode) +
      (dateOrder.hashCode) +
      (symbol.hashCode) +
      (isin == null ? 0 : isin!.hashCode) +
      (side == null ? 0 : side!.hashCode) +
      (quantity.hashCode) +
      (price == null ? 0 : price!.hashCode) +
      (amount == null ? 0 : amount!.hashCode) +
      (charges == null ? 0 : charges!.hashCode) +
      (tradeId == null ? 0 : tradeId!.hashCode);

  @override
  String toString() =>
      'TradeMapping[headerLine=$headerLine, date=$date, dateOrder=$dateOrder, symbol=$symbol, isin=$isin, side=$side, quantity=$quantity, price=$price, amount=$amount, charges=$charges, tradeId=$tradeId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'headerLine'] = this.headerLine;

    json[r'date'] = this.date;

    json[r'dateOrder'] = this.dateOrder;

    json[r'symbol'] = this.symbol;
    if (this.isin != null) {
      json[r'isin'] = this.isin;
    } else {
      json[r'isin'] = null;
    }
    if (this.side != null) {
      json[r'side'] = this.side;
    } else {
      json[r'side'] = null;
    }

    json[r'quantity'] = this.quantity;
    if (this.price != null) {
      json[r'price'] = this.price;
    } else {
      json[r'price'] = null;
    }
    if (this.amount != null) {
      json[r'amount'] = this.amount;
    } else {
      json[r'amount'] = null;
    }
    if (this.charges != null) {
      json[r'charges'] = this.charges;
    } else {
      json[r'charges'] = null;
    }
    if (this.tradeId != null) {
      json[r'tradeId'] = this.tradeId;
    } else {
      json[r'tradeId'] = null;
    }
    return json;
  }

  /// Returns a new [TradeMapping] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TradeMapping? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'headerLine'), 'Required key "TradeMapping[headerLine]" is missing from JSON.');
        assert(json[r'headerLine'] != null, 'Required key "TradeMapping[headerLine]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "TradeMapping[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "TradeMapping[date]" has a null value in JSON.');
        assert(json.containsKey(r'dateOrder'), 'Required key "TradeMapping[dateOrder]" is missing from JSON.');
        assert(json[r'dateOrder'] != null, 'Required key "TradeMapping[dateOrder]" has a null value in JSON.');
        assert(json.containsKey(r'symbol'), 'Required key "TradeMapping[symbol]" is missing from JSON.');
        assert(json[r'symbol'] != null, 'Required key "TradeMapping[symbol]" has a null value in JSON.');
        assert(json.containsKey(r'isin'), 'Required key "TradeMapping[isin]" is missing from JSON.');
        assert(json.containsKey(r'side'), 'Required key "TradeMapping[side]" is missing from JSON.');
        assert(json.containsKey(r'quantity'), 'Required key "TradeMapping[quantity]" is missing from JSON.');
        assert(json[r'quantity'] != null, 'Required key "TradeMapping[quantity]" has a null value in JSON.');
        assert(json.containsKey(r'price'), 'Required key "TradeMapping[price]" is missing from JSON.');
        assert(json.containsKey(r'amount'), 'Required key "TradeMapping[amount]" is missing from JSON.');
        assert(json.containsKey(r'charges'), 'Required key "TradeMapping[charges]" is missing from JSON.');
        assert(json.containsKey(r'tradeId'), 'Required key "TradeMapping[tradeId]" is missing from JSON.');
        return true;
      }());

      return TradeMapping(
        headerLine: mapValueOfType<int>(json, r'headerLine')!,
        date: mapValueOfType<int>(json, r'date')!,
        dateOrder: DateOrder.fromJson(json[r'dateOrder'])!,
        symbol: mapValueOfType<int>(json, r'symbol')!,
        isin: mapValueOfType<int>(json, r'isin'),
        side: mapValueOfType<int>(json, r'side'),
        quantity: mapValueOfType<int>(json, r'quantity')!,
        price: mapValueOfType<int>(json, r'price'),
        amount: mapValueOfType<int>(json, r'amount'),
        charges: mapValueOfType<int>(json, r'charges'),
        tradeId: mapValueOfType<int>(json, r'tradeId'),
      );
    }
    return null;
  }

  static List<TradeMapping> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TradeMapping>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TradeMapping.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TradeMapping> mapFromJson(dynamic json) {
    final map = <String, TradeMapping>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TradeMapping.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TradeMapping-objects as value to a dart map
  static Map<String, List<TradeMapping>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TradeMapping>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TradeMapping.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'headerLine',
    'date',
    'dateOrder',
    'symbol',
    'isin',
    'side',
    'quantity',
    'price',
    'amount',
    'charges',
    'tradeId',
  };
}
