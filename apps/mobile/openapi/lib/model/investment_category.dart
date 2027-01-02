//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class InvestmentCategory {
  /// Returns a new [InvestmentCategory] instance.
  InvestmentCategory({
    required this.kind,
    required this.count,
    required this.value,
    required this.invested,
    required this.gain,
    required this.yearlyReturn,
  });

  /// Never a loan or a split.
  AccountHolds kind;

  /// How many are held now.
  int count;

  /// Whole paise, so 12550 is ₹125.50.
  int value;

  /// Empty when the cost of at least one is not known.
  int? invested;

  /// Whole paise, so 12550 is ₹125.50.
  int? gain;

  /// In percent a year (XIRR). Empty when it is not known.
  num? yearlyReturn;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is InvestmentCategory &&
          other.kind == kind &&
          other.count == count &&
          other.value == value &&
          other.invested == invested &&
          other.gain == gain &&
          other.yearlyReturn == yearlyReturn;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (kind.hashCode) +
      (count.hashCode) +
      (value.hashCode) +
      (invested == null ? 0 : invested!.hashCode) +
      (gain == null ? 0 : gain!.hashCode) +
      (yearlyReturn == null ? 0 : yearlyReturn!.hashCode);

  @override
  String toString() =>
      'InvestmentCategory[kind=$kind, count=$count, value=$value, invested=$invested, gain=$gain, yearlyReturn=$yearlyReturn]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'kind'] = this.kind;

    json[r'count'] = this.count;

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
    return json;
  }

  /// Returns a new [InvestmentCategory] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static InvestmentCategory? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'kind'), 'Required key "InvestmentCategory[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "InvestmentCategory[kind]" has a null value in JSON.');
        assert(json.containsKey(r'count'), 'Required key "InvestmentCategory[count]" is missing from JSON.');
        assert(json[r'count'] != null, 'Required key "InvestmentCategory[count]" has a null value in JSON.');
        assert(json.containsKey(r'value'), 'Required key "InvestmentCategory[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "InvestmentCategory[value]" has a null value in JSON.');
        assert(json.containsKey(r'invested'), 'Required key "InvestmentCategory[invested]" is missing from JSON.');
        assert(json.containsKey(r'gain'), 'Required key "InvestmentCategory[gain]" is missing from JSON.');
        assert(
            json.containsKey(r'yearlyReturn'), 'Required key "InvestmentCategory[yearlyReturn]" is missing from JSON.');
        return true;
      }());

      return InvestmentCategory(
        kind: AccountHolds.fromJson(json[r'kind'])!,
        count: mapValueOfType<int>(json, r'count')!,
        value: mapValueOfType<int>(json, r'value')!,
        invested: mapValueOfType<int>(json, r'invested'),
        gain: mapValueOfType<int>(json, r'gain'),
        yearlyReturn: json[r'yearlyReturn'] == null ? null : num.parse('${json[r'yearlyReturn']}'),
      );
    }
    return null;
  }

  static List<InvestmentCategory> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <InvestmentCategory>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = InvestmentCategory.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, InvestmentCategory> mapFromJson(dynamic json) {
    final map = <String, InvestmentCategory>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = InvestmentCategory.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of InvestmentCategory-objects as value to a dart map
  static Map<String, List<InvestmentCategory>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<InvestmentCategory>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = InvestmentCategory.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'kind',
    'count',
    'value',
    'invested',
    'gain',
    'yearlyReturn',
  };
}
