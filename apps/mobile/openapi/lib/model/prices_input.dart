//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PricesInput {
  /// Returns a new [PricesInput] instance.
  PricesInput({
    required this.date,
    this.prices = const [],
  });

  String date;

  List<PriceInput> prices;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PricesInput && other.date == date && _deepEquality.equals(other.prices, prices);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) + (prices.hashCode);

  @override
  String toString() => 'PricesInput[date=$date, prices=$prices]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'prices'] = this.prices;
    return json;
  }

  /// Returns a new [PricesInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PricesInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "PricesInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "PricesInput[date]" has a null value in JSON.');
        assert(json.containsKey(r'prices'), 'Required key "PricesInput[prices]" is missing from JSON.');
        assert(json[r'prices'] != null, 'Required key "PricesInput[prices]" has a null value in JSON.');
        return true;
      }());

      return PricesInput(
        date: mapValueOfType<String>(json, r'date')!,
        prices: PriceInput.listFromJson(json[r'prices']),
      );
    }
    return null;
  }

  static List<PricesInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PricesInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PricesInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PricesInput> mapFromJson(dynamic json) {
    final map = <String, PricesInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PricesInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PricesInput-objects as value to a dart map
  static Map<String, List<PricesInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PricesInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PricesInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'date',
    'prices',
  };
}
