//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class RewardPlanInput {
  /// Returns a new [RewardPlanInput] instance.
  RewardPlanInput({
    required this.earn,
    required this.per,
    required this.kind,
    required this.statementDay,
    required this.cap,
    required this.pointValue,
    required this.validMonths,
    this.rules = const [],
  });

  /// Minimum value: 0
  /// Maximum value: 1000000
  int earn;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int per;

  RewardKind kind;

  /// Minimum value: 1
  /// Maximum value: 31
  int? statementDay;

  /// Minimum value: 0
  /// Maximum value: 1000000000
  int? cap;

  /// Minimum value: 0
  /// Maximum value: 10000000
  int? pointValue;

  /// Minimum value: 1
  /// Maximum value: 120
  int? validMonths;

  List<RewardRuleInput> rules;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RewardPlanInput &&
          other.earn == earn &&
          other.per == per &&
          other.kind == kind &&
          other.statementDay == statementDay &&
          other.cap == cap &&
          other.pointValue == pointValue &&
          other.validMonths == validMonths &&
          _deepEquality.equals(other.rules, rules);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (earn.hashCode) +
      (per.hashCode) +
      (kind.hashCode) +
      (statementDay == null ? 0 : statementDay!.hashCode) +
      (cap == null ? 0 : cap!.hashCode) +
      (pointValue == null ? 0 : pointValue!.hashCode) +
      (validMonths == null ? 0 : validMonths!.hashCode) +
      (rules.hashCode);

  @override
  String toString() =>
      'RewardPlanInput[earn=$earn, per=$per, kind=$kind, statementDay=$statementDay, cap=$cap, pointValue=$pointValue, validMonths=$validMonths, rules=$rules]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'earn'] = this.earn;

    json[r'per'] = this.per;

    json[r'kind'] = this.kind;
    if (this.statementDay != null) {
      json[r'statementDay'] = this.statementDay;
    } else {
      json[r'statementDay'] = null;
    }
    if (this.cap != null) {
      json[r'cap'] = this.cap;
    } else {
      json[r'cap'] = null;
    }
    if (this.pointValue != null) {
      json[r'pointValue'] = this.pointValue;
    } else {
      json[r'pointValue'] = null;
    }
    if (this.validMonths != null) {
      json[r'validMonths'] = this.validMonths;
    } else {
      json[r'validMonths'] = null;
    }

    json[r'rules'] = this.rules;
    return json;
  }

  /// Returns a new [RewardPlanInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static RewardPlanInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'earn'), 'Required key "RewardPlanInput[earn]" is missing from JSON.');
        assert(json[r'earn'] != null, 'Required key "RewardPlanInput[earn]" has a null value in JSON.');
        assert(json.containsKey(r'per'), 'Required key "RewardPlanInput[per]" is missing from JSON.');
        assert(json[r'per'] != null, 'Required key "RewardPlanInput[per]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "RewardPlanInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "RewardPlanInput[kind]" has a null value in JSON.');
        assert(json.containsKey(r'statementDay'), 'Required key "RewardPlanInput[statementDay]" is missing from JSON.');
        assert(json.containsKey(r'cap'), 'Required key "RewardPlanInput[cap]" is missing from JSON.');
        assert(json.containsKey(r'pointValue'), 'Required key "RewardPlanInput[pointValue]" is missing from JSON.');
        assert(json.containsKey(r'validMonths'), 'Required key "RewardPlanInput[validMonths]" is missing from JSON.');
        assert(json.containsKey(r'rules'), 'Required key "RewardPlanInput[rules]" is missing from JSON.');
        assert(json[r'rules'] != null, 'Required key "RewardPlanInput[rules]" has a null value in JSON.');
        return true;
      }());

      return RewardPlanInput(
        earn: mapValueOfType<int>(json, r'earn')!,
        per: mapValueOfType<int>(json, r'per')!,
        kind: RewardKind.fromJson(json[r'kind'])!,
        statementDay: mapValueOfType<int>(json, r'statementDay'),
        cap: mapValueOfType<int>(json, r'cap'),
        pointValue: mapValueOfType<int>(json, r'pointValue'),
        validMonths: mapValueOfType<int>(json, r'validMonths'),
        rules: RewardRuleInput.listFromJson(json[r'rules']),
      );
    }
    return null;
  }

  static List<RewardPlanInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <RewardPlanInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = RewardPlanInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, RewardPlanInput> mapFromJson(dynamic json) {
    final map = <String, RewardPlanInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = RewardPlanInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of RewardPlanInput-objects as value to a dart map
  static Map<String, List<RewardPlanInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<RewardPlanInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = RewardPlanInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'earn',
    'per',
    'kind',
    'statementDay',
    'cap',
    'pointValue',
    'validMonths',
    'rules',
  };
}
