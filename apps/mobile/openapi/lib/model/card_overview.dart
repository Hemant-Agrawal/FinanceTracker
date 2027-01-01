//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CardOverview {
  /// Returns a new [CardOverview] instance.
  CardOverview({
    required this.terms,
    required this.statement,
    required this.billed,
    required this.month,
    required this.quarter,
    required this.year,
    required this.financialYear,
    this.goals = const [],
    required this.value,
  });

  CardTerms terms;

  CardSpent statement;

  CardBill billed;

  CardSpent month;

  CardSpent quarter;

  CardSpent year;

  CardSpent financialYear;

  List<CardGoalProgress> goals;

  CardValue value;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CardOverview &&
          other.terms == terms &&
          other.statement == statement &&
          other.billed == billed &&
          other.month == month &&
          other.quarter == quarter &&
          other.year == year &&
          other.financialYear == financialYear &&
          _deepEquality.equals(other.goals, goals) &&
          other.value == value;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (terms.hashCode) +
      (statement.hashCode) +
      (billed.hashCode) +
      (month.hashCode) +
      (quarter.hashCode) +
      (year.hashCode) +
      (financialYear.hashCode) +
      (goals.hashCode) +
      (value.hashCode);

  @override
  String toString() =>
      'CardOverview[terms=$terms, statement=$statement, billed=$billed, month=$month, quarter=$quarter, year=$year, financialYear=$financialYear, goals=$goals, value=$value]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'terms'] = this.terms;

    json[r'statement'] = this.statement;

    json[r'billed'] = this.billed;

    json[r'month'] = this.month;

    json[r'quarter'] = this.quarter;

    json[r'year'] = this.year;

    json[r'financialYear'] = this.financialYear;

    json[r'goals'] = this.goals;

    json[r'value'] = this.value;
    return json;
  }

  /// Returns a new [CardOverview] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CardOverview? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'terms'), 'Required key "CardOverview[terms]" is missing from JSON.');
        assert(json[r'terms'] != null, 'Required key "CardOverview[terms]" has a null value in JSON.');
        assert(json.containsKey(r'statement'), 'Required key "CardOverview[statement]" is missing from JSON.');
        assert(json[r'statement'] != null, 'Required key "CardOverview[statement]" has a null value in JSON.');
        assert(json.containsKey(r'billed'), 'Required key "CardOverview[billed]" is missing from JSON.');
        assert(json[r'billed'] != null, 'Required key "CardOverview[billed]" has a null value in JSON.');
        assert(json.containsKey(r'month'), 'Required key "CardOverview[month]" is missing from JSON.');
        assert(json[r'month'] != null, 'Required key "CardOverview[month]" has a null value in JSON.');
        assert(json.containsKey(r'quarter'), 'Required key "CardOverview[quarter]" is missing from JSON.');
        assert(json[r'quarter'] != null, 'Required key "CardOverview[quarter]" has a null value in JSON.');
        assert(json.containsKey(r'year'), 'Required key "CardOverview[year]" is missing from JSON.');
        assert(json[r'year'] != null, 'Required key "CardOverview[year]" has a null value in JSON.');
        assert(json.containsKey(r'financialYear'), 'Required key "CardOverview[financialYear]" is missing from JSON.');
        assert(json[r'financialYear'] != null, 'Required key "CardOverview[financialYear]" has a null value in JSON.');
        assert(json.containsKey(r'goals'), 'Required key "CardOverview[goals]" is missing from JSON.');
        assert(json[r'goals'] != null, 'Required key "CardOverview[goals]" has a null value in JSON.');
        assert(json.containsKey(r'value'), 'Required key "CardOverview[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "CardOverview[value]" has a null value in JSON.');
        return true;
      }());

      return CardOverview(
        terms: CardTerms.fromJson(json[r'terms'])!,
        statement: CardSpent.fromJson(json[r'statement'])!,
        billed: CardBill.fromJson(json[r'billed'])!,
        month: CardSpent.fromJson(json[r'month'])!,
        quarter: CardSpent.fromJson(json[r'quarter'])!,
        year: CardSpent.fromJson(json[r'year'])!,
        financialYear: CardSpent.fromJson(json[r'financialYear'])!,
        goals: CardGoalProgress.listFromJson(json[r'goals']),
        value: CardValue.fromJson(json[r'value'])!,
      );
    }
    return null;
  }

  static List<CardOverview> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardOverview>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardOverview.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CardOverview> mapFromJson(dynamic json) {
    final map = <String, CardOverview>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CardOverview.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CardOverview-objects as value to a dart map
  static Map<String, List<CardOverview>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CardOverview>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CardOverview.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'terms',
    'statement',
    'billed',
    'month',
    'quarter',
    'year',
    'financialYear',
    'goals',
    'value',
  };
}
