//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Portfolio {
  /// Returns a new [Portfolio] instance.
  Portfolio({
    this.holdings = const [],
    this.categories = const [],
    required this.value,
    required this.invested,
    required this.gain,
    required this.yearlyReturn,
    required this.dailyPrices,
  });

  List<Holding> holdings;

  /// The largest first.
  List<InvestmentCategory> categories;

  /// Everything, with what is typed in by hand.
  int value;

  /// Whole paise, so 12550 is ₹125.50.
  int? invested;

  /// Whole paise, so 12550 is ₹125.50.
  int? gain;

  /// In percent a year (XIRR). Empty when it is not known.
  num? yearlyReturn;

  /// Whether prices of funds are updated between statements.
  bool dailyPrices;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Portfolio &&
          _deepEquality.equals(other.holdings, holdings) &&
          _deepEquality.equals(other.categories, categories) &&
          other.value == value &&
          other.invested == invested &&
          other.gain == gain &&
          other.yearlyReturn == yearlyReturn &&
          other.dailyPrices == dailyPrices;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (holdings.hashCode) +
      (categories.hashCode) +
      (value.hashCode) +
      (invested == null ? 0 : invested!.hashCode) +
      (gain == null ? 0 : gain!.hashCode) +
      (yearlyReturn == null ? 0 : yearlyReturn!.hashCode) +
      (dailyPrices.hashCode);

  @override
  String toString() =>
      'Portfolio[holdings=$holdings, categories=$categories, value=$value, invested=$invested, gain=$gain, yearlyReturn=$yearlyReturn, dailyPrices=$dailyPrices]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'holdings'] = this.holdings;

    json[r'categories'] = this.categories;

    json[r'value'] = this.value;
    if (this.invested != null) {
      json[r'invested'] = this.invested;
    } else {
      json[r'invested'] = null;
    }
    if (this.gain != null) {
      json[r'gain'] = this.gain;
    } else {
      json[r'gain'] = null;
    }
    if (this.yearlyReturn != null) {
      json[r'yearlyReturn'] = this.yearlyReturn;
    } else {
      json[r'yearlyReturn'] = null;
    }

    json[r'dailyPrices'] = this.dailyPrices;
    return json;
  }

  /// Returns a new [Portfolio] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Portfolio? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'holdings'), 'Required key "Portfolio[holdings]" is missing from JSON.');
        assert(json[r'holdings'] != null, 'Required key "Portfolio[holdings]" has a null value in JSON.');
        assert(json.containsKey(r'categories'), 'Required key "Portfolio[categories]" is missing from JSON.');
        assert(json[r'categories'] != null, 'Required key "Portfolio[categories]" has a null value in JSON.');
        assert(json.containsKey(r'value'), 'Required key "Portfolio[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "Portfolio[value]" has a null value in JSON.');
        assert(json.containsKey(r'invested'), 'Required key "Portfolio[invested]" is missing from JSON.');
        assert(json.containsKey(r'gain'), 'Required key "Portfolio[gain]" is missing from JSON.');
        assert(json.containsKey(r'yearlyReturn'), 'Required key "Portfolio[yearlyReturn]" is missing from JSON.');
        assert(json.containsKey(r'dailyPrices'), 'Required key "Portfolio[dailyPrices]" is missing from JSON.');
        assert(json[r'dailyPrices'] != null, 'Required key "Portfolio[dailyPrices]" has a null value in JSON.');
        return true;
      }());

      return Portfolio(
        holdings: Holding.listFromJson(json[r'holdings']),
        categories: InvestmentCategory.listFromJson(json[r'categories']),
        value: mapValueOfType<int>(json, r'value')!,
        invested: mapValueOfType<int>(json, r'invested'),
        gain: mapValueOfType<int>(json, r'gain'),
        yearlyReturn: json[r'yearlyReturn'] == null ? null : num.parse('${json[r'yearlyReturn']}'),
        dailyPrices: mapValueOfType<bool>(json, r'dailyPrices')!,
      );
    }
    return null;
  }

  static List<Portfolio> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Portfolio>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Portfolio.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Portfolio> mapFromJson(dynamic json) {
    final map = <String, Portfolio>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Portfolio.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Portfolio-objects as value to a dart map
  static Map<String, List<Portfolio>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Portfolio>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Portfolio.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'holdings',
    'categories',
    'value',
    'invested',
    'gain',
    'yearlyReturn',
    'dailyPrices',
  };
}
