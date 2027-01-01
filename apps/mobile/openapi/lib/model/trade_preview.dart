//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TradePreview {
  /// Returns a new [TradePreview] instance.
  TradePreview({
    required this.mapping,
    this.columns = const [],
    required this.leftOut,
    this.stocks = const [],
  });

  TradeMapping mapping;

  List<String> columns;

  /// Rows that are not a purchase or sale of a share.
  int leftOut;

  List<TradedStock> stocks;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TradePreview &&
          other.mapping == mapping &&
          _deepEquality.equals(other.columns, columns) &&
          other.leftOut == leftOut &&
          _deepEquality.equals(other.stocks, stocks);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (mapping.hashCode) + (columns.hashCode) + (leftOut.hashCode) + (stocks.hashCode);

  @override
  String toString() => 'TradePreview[mapping=$mapping, columns=$columns, leftOut=$leftOut, stocks=$stocks]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'mapping'] = this.mapping;

    json[r'columns'] = this.columns;

    json[r'leftOut'] = this.leftOut;

    json[r'stocks'] = this.stocks;
    return json;
  }

  /// Returns a new [TradePreview] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TradePreview? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'mapping'), 'Required key "TradePreview[mapping]" is missing from JSON.');
        assert(json[r'mapping'] != null, 'Required key "TradePreview[mapping]" has a null value in JSON.');
        assert(json.containsKey(r'columns'), 'Required key "TradePreview[columns]" is missing from JSON.');
        assert(json[r'columns'] != null, 'Required key "TradePreview[columns]" has a null value in JSON.');
        assert(json.containsKey(r'leftOut'), 'Required key "TradePreview[leftOut]" is missing from JSON.');
        assert(json[r'leftOut'] != null, 'Required key "TradePreview[leftOut]" has a null value in JSON.');
        assert(json.containsKey(r'stocks'), 'Required key "TradePreview[stocks]" is missing from JSON.');
        assert(json[r'stocks'] != null, 'Required key "TradePreview[stocks]" has a null value in JSON.');
        return true;
      }());

      return TradePreview(
        mapping: TradeMapping.fromJson(json[r'mapping'])!,
        columns: json[r'columns'] is Iterable
            ? (json[r'columns'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        leftOut: mapValueOfType<int>(json, r'leftOut')!,
        stocks: TradedStock.listFromJson(json[r'stocks']),
      );
    }
    return null;
  }

  static List<TradePreview> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TradePreview>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TradePreview.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TradePreview> mapFromJson(dynamic json) {
    final map = <String, TradePreview>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TradePreview.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TradePreview-objects as value to a dart map
  static Map<String, List<TradePreview>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TradePreview>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TradePreview.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'mapping',
    'columns',
    'leftOut',
    'stocks',
  };
}
