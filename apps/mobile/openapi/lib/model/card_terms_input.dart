//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CardTermsInput {
  /// Returns a new [CardTermsInput] instance.
  CardTermsInput({
    required this.statementDay,
    required this.annualFee,
    required this.feeDate,
    required this.skipsUnrewarded,
    this.goals = const [],
  });

  /// Minimum value: 1
  /// Maximum value: 31
  int? statementDay;

  /// Minimum value: 0
  /// Maximum value: 1000000000
  int annualFee;

  String? feeDate;

  bool skipsUnrewarded;

  List<CardGoalInput> goals;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CardTermsInput &&
          other.statementDay == statementDay &&
          other.annualFee == annualFee &&
          other.feeDate == feeDate &&
          other.skipsUnrewarded == skipsUnrewarded &&
          _deepEquality.equals(other.goals, goals);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (statementDay == null ? 0 : statementDay!.hashCode) +
      (annualFee.hashCode) +
      (feeDate == null ? 0 : feeDate!.hashCode) +
      (skipsUnrewarded.hashCode) +
      (goals.hashCode);

  @override
  String toString() =>
      'CardTermsInput[statementDay=$statementDay, annualFee=$annualFee, feeDate=$feeDate, skipsUnrewarded=$skipsUnrewarded, goals=$goals]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.statementDay != null) {
      json[r'statementDay'] = this.statementDay;
    } else {
      json[r'statementDay'] = null;
    }

    json[r'annualFee'] = this.annualFee;
    if (this.feeDate != null) {
      json[r'feeDate'] = this.feeDate;
    } else {
      json[r'feeDate'] = null;
    }

    json[r'skipsUnrewarded'] = this.skipsUnrewarded;

    json[r'goals'] = this.goals;
    return json;
  }

  /// Returns a new [CardTermsInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CardTermsInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'statementDay'), 'Required key "CardTermsInput[statementDay]" is missing from JSON.');
        assert(json.containsKey(r'annualFee'), 'Required key "CardTermsInput[annualFee]" is missing from JSON.');
        assert(json[r'annualFee'] != null, 'Required key "CardTermsInput[annualFee]" has a null value in JSON.');
        assert(json.containsKey(r'feeDate'), 'Required key "CardTermsInput[feeDate]" is missing from JSON.');
        assert(json.containsKey(r'skipsUnrewarded'),
            'Required key "CardTermsInput[skipsUnrewarded]" is missing from JSON.');
        assert(json[r'skipsUnrewarded'] != null,
            'Required key "CardTermsInput[skipsUnrewarded]" has a null value in JSON.');
        assert(json.containsKey(r'goals'), 'Required key "CardTermsInput[goals]" is missing from JSON.');
        assert(json[r'goals'] != null, 'Required key "CardTermsInput[goals]" has a null value in JSON.');
        return true;
      }());

      return CardTermsInput(
        statementDay: mapValueOfType<int>(json, r'statementDay'),
        annualFee: mapValueOfType<int>(json, r'annualFee')!,
        feeDate: mapValueOfType<String>(json, r'feeDate'),
        skipsUnrewarded: mapValueOfType<bool>(json, r'skipsUnrewarded')!,
        goals: CardGoalInput.listFromJson(json[r'goals']),
      );
    }
    return null;
  }

  static List<CardTermsInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardTermsInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardTermsInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CardTermsInput> mapFromJson(dynamic json) {
    final map = <String, CardTermsInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CardTermsInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CardTermsInput-objects as value to a dart map
  static Map<String, List<CardTermsInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CardTermsInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CardTermsInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'statementDay',
    'annualFee',
    'feeDate',
    'skipsUnrewarded',
    'goals',
  };
}
