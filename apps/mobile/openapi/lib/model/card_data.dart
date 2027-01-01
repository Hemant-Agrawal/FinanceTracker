//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CardData {
  /// Returns a new [CardData] instance.
  CardData({
    required this.from,
    required this.to,
    required this.unit,
    this.labels = const [],
    this.series = const [],
    required this.total,
    required this.before,
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String from;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String to;

  CardUnit unit;

  /// Days are dates, weeks start on their Monday, months are YYYY-MM, weekdays 1 (Monday) to 7.
  List<String> labels;

  List<CardSeries> series;

  /// Whole paise, so 12550 is ₹125.50.
  int total;

  /// The same stretch before. Empty when it was not asked for or makes no sense.
  CardBefore? before;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CardData &&
          other.from == from &&
          other.to == to &&
          other.unit == unit &&
          _deepEquality.equals(other.labels, labels) &&
          _deepEquality.equals(other.series, series) &&
          other.total == total &&
          other.before == before;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (from.hashCode) +
      (to.hashCode) +
      (unit.hashCode) +
      (labels.hashCode) +
      (series.hashCode) +
      (total.hashCode) +
      (before == null ? 0 : before!.hashCode);

  @override
  String toString() =>
      'CardData[from=$from, to=$to, unit=$unit, labels=$labels, series=$series, total=$total, before=$before]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'from'] = this.from;

    json[r'to'] = this.to;

    json[r'unit'] = this.unit;

    json[r'labels'] = this.labels;

    json[r'series'] = this.series;

    json[r'total'] = this.total;
    if (this.before != null) {
      json[r'before'] = this.before;
    } else {
      json[r'before'] = null;
    }
    return json;
  }

  /// Returns a new [CardData] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CardData? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'from'), 'Required key "CardData[from]" is missing from JSON.');
        assert(json[r'from'] != null, 'Required key "CardData[from]" has a null value in JSON.');
        assert(json.containsKey(r'to'), 'Required key "CardData[to]" is missing from JSON.');
        assert(json[r'to'] != null, 'Required key "CardData[to]" has a null value in JSON.');
        assert(json.containsKey(r'unit'), 'Required key "CardData[unit]" is missing from JSON.');
        assert(json[r'unit'] != null, 'Required key "CardData[unit]" has a null value in JSON.');
        assert(json.containsKey(r'labels'), 'Required key "CardData[labels]" is missing from JSON.');
        assert(json[r'labels'] != null, 'Required key "CardData[labels]" has a null value in JSON.');
        assert(json.containsKey(r'series'), 'Required key "CardData[series]" is missing from JSON.');
        assert(json[r'series'] != null, 'Required key "CardData[series]" has a null value in JSON.');
        assert(json.containsKey(r'total'), 'Required key "CardData[total]" is missing from JSON.');
        assert(json[r'total'] != null, 'Required key "CardData[total]" has a null value in JSON.');
        assert(json.containsKey(r'before'), 'Required key "CardData[before]" is missing from JSON.');
        return true;
      }());

      return CardData(
        from: mapValueOfType<String>(json, r'from')!,
        to: mapValueOfType<String>(json, r'to')!,
        unit: CardUnit.fromJson(json[r'unit'])!,
        labels: json[r'labels'] is Iterable
            ? (json[r'labels'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        series: CardSeries.listFromJson(json[r'series']),
        total: mapValueOfType<int>(json, r'total')!,
        before: CardBefore.fromJson(json[r'before']),
      );
    }
    return null;
  }

  static List<CardData> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardData>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardData.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CardData> mapFromJson(dynamic json) {
    final map = <String, CardData>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CardData.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CardData-objects as value to a dart map
  static Map<String, List<CardData>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CardData>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CardData.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'from',
    'to',
    'unit',
    'labels',
    'series',
    'total',
    'before',
  };
}
