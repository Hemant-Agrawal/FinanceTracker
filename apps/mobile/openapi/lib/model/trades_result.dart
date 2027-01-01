//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TradesResult {
  /// Returns a new [TradesResult] instance.
  TradesResult({
    required this.id,
    required this.stocks,
    required this.trades,
  });

  String id;

  int stocks;

  int trades;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TradesResult && other.id == id && other.stocks == stocks && other.trades == trades;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (stocks.hashCode) + (trades.hashCode);

  @override
  String toString() => 'TradesResult[id=$id, stocks=$stocks, trades=$trades]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'stocks'] = this.stocks;

    json[r'trades'] = this.trades;
    return json;
  }

  /// Returns a new [TradesResult] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TradesResult? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "TradesResult[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "TradesResult[id]" has a null value in JSON.');
        assert(json.containsKey(r'stocks'), 'Required key "TradesResult[stocks]" is missing from JSON.');
        assert(json[r'stocks'] != null, 'Required key "TradesResult[stocks]" has a null value in JSON.');
        assert(json.containsKey(r'trades'), 'Required key "TradesResult[trades]" is missing from JSON.');
        assert(json[r'trades'] != null, 'Required key "TradesResult[trades]" has a null value in JSON.');
        return true;
      }());

      return TradesResult(
        id: mapValueOfType<String>(json, r'id')!,
        stocks: mapValueOfType<int>(json, r'stocks')!,
        trades: mapValueOfType<int>(json, r'trades')!,
      );
    }
    return null;
  }

  static List<TradesResult> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TradesResult>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TradesResult.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TradesResult> mapFromJson(dynamic json) {
    final map = <String, TradesResult>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TradesResult.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TradesResult-objects as value to a dart map
  static Map<String, List<TradesResult>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TradesResult>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TradesResult.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'stocks',
    'trades',
  };
}
