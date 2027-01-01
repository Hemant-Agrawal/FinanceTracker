//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TradedStock {
  /// Returns a new [TradedStock] instance.
  TradedStock({
    required this.key,
    required this.symbol,
    required this.isin,
    required this.trades,
    required this.newTrades,
    this.isNew,
    this.before,
    required this.units,
    required this.problem,
  });

  /// Names it in the import.
  String key;

  String symbol;

  String? isin;

  int trades;

  int newTrades;

  /// Not here yet.
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  bool? isNew;

  /// Held here now. Empty for a stock that is not here yet.
  int? before;

  /// Held after the import, in ten-thousandths.
  int units;

  String? problem;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TradedStock &&
          other.key == key &&
          other.symbol == symbol &&
          other.isin == isin &&
          other.trades == trades &&
          other.newTrades == newTrades &&
          other.isNew == isNew &&
          other.before == before &&
          other.units == units &&
          other.problem == problem;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (key.hashCode) +
      (symbol.hashCode) +
      (isin == null ? 0 : isin!.hashCode) +
      (trades.hashCode) +
      (newTrades.hashCode) +
      (isNew == null ? 0 : isNew!.hashCode) +
      (before == null ? 0 : before!.hashCode) +
      (units.hashCode) +
      (problem == null ? 0 : problem!.hashCode);

  @override
  String toString() =>
      'TradedStock[key=$key, symbol=$symbol, isin=$isin, trades=$trades, newTrades=$newTrades, isNew=$isNew, before=$before, units=$units, problem=$problem]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'key'] = this.key;

    json[r'symbol'] = this.symbol;
    if (this.isin != null) {
      json[r'isin'] = this.isin;
    } else {
      json[r'isin'] = null;
    }

    json[r'trades'] = this.trades;

    json[r'newTrades'] = this.newTrades;
    if (this.isNew != null) {
      json[r'isNew'] = this.isNew;
    }
    if (this.before != null) {
      json[r'before'] = this.before;
    }

    json[r'units'] = this.units;
    if (this.problem != null) {
      json[r'problem'] = this.problem;
    } else {
      json[r'problem'] = null;
    }
    return json;
  }

  /// Returns a new [TradedStock] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TradedStock? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'key'), 'Required key "TradedStock[key]" is missing from JSON.');
        assert(json[r'key'] != null, 'Required key "TradedStock[key]" has a null value in JSON.');
        assert(json.containsKey(r'symbol'), 'Required key "TradedStock[symbol]" is missing from JSON.');
        assert(json[r'symbol'] != null, 'Required key "TradedStock[symbol]" has a null value in JSON.');
        assert(json.containsKey(r'isin'), 'Required key "TradedStock[isin]" is missing from JSON.');
        assert(json.containsKey(r'trades'), 'Required key "TradedStock[trades]" is missing from JSON.');
        assert(json[r'trades'] != null, 'Required key "TradedStock[trades]" has a null value in JSON.');
        assert(json.containsKey(r'newTrades'), 'Required key "TradedStock[newTrades]" is missing from JSON.');
        assert(json[r'newTrades'] != null, 'Required key "TradedStock[newTrades]" has a null value in JSON.');
        assert(json.containsKey(r'units'), 'Required key "TradedStock[units]" is missing from JSON.');
        assert(json[r'units'] != null, 'Required key "TradedStock[units]" has a null value in JSON.');
        assert(json.containsKey(r'problem'), 'Required key "TradedStock[problem]" is missing from JSON.');
        return true;
      }());

      return TradedStock(
        key: mapValueOfType<String>(json, r'key')!,
        symbol: mapValueOfType<String>(json, r'symbol')!,
        isin: mapValueOfType<String>(json, r'isin'),
        trades: mapValueOfType<int>(json, r'trades')!,
        newTrades: mapValueOfType<int>(json, r'newTrades')!,
        isNew: mapValueOfType<bool>(json, r'isNew'),
        before: mapValueOfType<int>(json, r'before'),
        units: mapValueOfType<int>(json, r'units')!,
        problem: mapValueOfType<String>(json, r'problem'),
      );
    }
    return null;
  }

  static List<TradedStock> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TradedStock>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TradedStock.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TradedStock> mapFromJson(dynamic json) {
    final map = <String, TradedStock>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TradedStock.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TradedStock-objects as value to a dart map
  static Map<String, List<TradedStock>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TradedStock>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TradedStock.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'key',
    'symbol',
    'isin',
    'trades',
    'newTrades',
    'units',
    'problem',
  };
}
