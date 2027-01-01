//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TaxEstimate {
  /// Returns a new [TaxEstimate] instance.
  TaxEstimate({
    required this.short,
    required this.long,
    required this.shortRate,
    required this.longRate,
    required this.exempt,
    required this.tax,
    required this.left,
    required this.next,
  });

  TaxPart short;

  TaxPart long;

  /// In hundredths of a percent, so 850 is 8.5%.
  int shortRate;

  /// In hundredths of a percent, so 850 is 8.5%.
  int longRate;

  /// Long-term gain that is free of tax.
  int exempt;

  /// Whole paise, so 12550 is ₹125.50.
  int tax;

  /// What stays after tax.
  int left;

  TaxWait? next;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TaxEstimate &&
          other.short == short &&
          other.long == long &&
          other.shortRate == shortRate &&
          other.longRate == longRate &&
          other.exempt == exempt &&
          other.tax == tax &&
          other.left == left &&
          other.next == next;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (short.hashCode) +
      (long.hashCode) +
      (shortRate.hashCode) +
      (longRate.hashCode) +
      (exempt.hashCode) +
      (tax.hashCode) +
      (left.hashCode) +
      (next == null ? 0 : next!.hashCode);

  @override
  String toString() =>
      'TaxEstimate[short=$short, long=$long, shortRate=$shortRate, longRate=$longRate, exempt=$exempt, tax=$tax, left=$left, next=$next]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'short'] = this.short;

    json[r'long'] = this.long;

    json[r'shortRate'] = this.shortRate;

    json[r'longRate'] = this.longRate;

    json[r'exempt'] = this.exempt;

    json[r'tax'] = this.tax;

    json[r'left'] = this.left;
    if (this.next != null) {
      json[r'next'] = this.next;
    } else {
      json[r'next'] = null;
    }
    return json;
  }

  /// Returns a new [TaxEstimate] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TaxEstimate? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'short'), 'Required key "TaxEstimate[short]" is missing from JSON.');
        assert(json[r'short'] != null, 'Required key "TaxEstimate[short]" has a null value in JSON.');
        assert(json.containsKey(r'long'), 'Required key "TaxEstimate[long]" is missing from JSON.');
        assert(json[r'long'] != null, 'Required key "TaxEstimate[long]" has a null value in JSON.');
        assert(json.containsKey(r'shortRate'), 'Required key "TaxEstimate[shortRate]" is missing from JSON.');
        assert(json[r'shortRate'] != null, 'Required key "TaxEstimate[shortRate]" has a null value in JSON.');
        assert(json.containsKey(r'longRate'), 'Required key "TaxEstimate[longRate]" is missing from JSON.');
        assert(json[r'longRate'] != null, 'Required key "TaxEstimate[longRate]" has a null value in JSON.');
        assert(json.containsKey(r'exempt'), 'Required key "TaxEstimate[exempt]" is missing from JSON.');
        assert(json[r'exempt'] != null, 'Required key "TaxEstimate[exempt]" has a null value in JSON.');
        assert(json.containsKey(r'tax'), 'Required key "TaxEstimate[tax]" is missing from JSON.');
        assert(json[r'tax'] != null, 'Required key "TaxEstimate[tax]" has a null value in JSON.');
        assert(json.containsKey(r'left'), 'Required key "TaxEstimate[left]" is missing from JSON.');
        assert(json[r'left'] != null, 'Required key "TaxEstimate[left]" has a null value in JSON.');
        assert(json.containsKey(r'next'), 'Required key "TaxEstimate[next]" is missing from JSON.');
        return true;
      }());

      return TaxEstimate(
        short: TaxPart.fromJson(json[r'short'])!,
        long: TaxPart.fromJson(json[r'long'])!,
        shortRate: mapValueOfType<int>(json, r'shortRate')!,
        longRate: mapValueOfType<int>(json, r'longRate')!,
        exempt: mapValueOfType<int>(json, r'exempt')!,
        tax: mapValueOfType<int>(json, r'tax')!,
        left: mapValueOfType<int>(json, r'left')!,
        next: TaxWait.fromJson(json[r'next']),
      );
    }
    return null;
  }

  static List<TaxEstimate> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TaxEstimate>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TaxEstimate.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TaxEstimate> mapFromJson(dynamic json) {
    final map = <String, TaxEstimate>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TaxEstimate.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TaxEstimate-objects as value to a dart map
  static Map<String, List<TaxEstimate>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TaxEstimate>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TaxEstimate.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'short',
    'long',
    'shortRate',
    'longRate',
    'exempt',
    'tax',
    'left',
    'next',
  };
}
