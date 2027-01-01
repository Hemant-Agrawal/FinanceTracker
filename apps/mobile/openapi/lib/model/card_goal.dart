//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CardGoal {
  /// Returns a new [CardGoal] instance.
  CardGoal({
    required this.kind,
    required this.label,
    required this.spend,
    required this.period,
    required this.worth,
  });

  CardGoalKind kind;

  /// Can be empty for the fee.
  String label;

  /// Whole paise, so 12550 is ₹125.50.
  int spend;

  CardGoalPeriod period;

  /// Whole paise, so 12550 is ₹125.50.
  int? worth;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CardGoal &&
          other.kind == kind &&
          other.label == label &&
          other.spend == spend &&
          other.period == period &&
          other.worth == worth;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (kind.hashCode) + (label.hashCode) + (spend.hashCode) + (period.hashCode) + (worth == null ? 0 : worth!.hashCode);

  @override
  String toString() => 'CardGoal[kind=$kind, label=$label, spend=$spend, period=$period, worth=$worth]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'kind'] = this.kind;

    json[r'label'] = this.label;

    json[r'spend'] = this.spend;

    json[r'period'] = this.period;
    if (this.worth != null) {
      json[r'worth'] = this.worth;
    } else {
      json[r'worth'] = null;
    }
    return json;
  }

  /// Returns a new [CardGoal] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CardGoal? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'kind'), 'Required key "CardGoal[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "CardGoal[kind]" has a null value in JSON.');
        assert(json.containsKey(r'label'), 'Required key "CardGoal[label]" is missing from JSON.');
        assert(json[r'label'] != null, 'Required key "CardGoal[label]" has a null value in JSON.');
        assert(json.containsKey(r'spend'), 'Required key "CardGoal[spend]" is missing from JSON.');
        assert(json[r'spend'] != null, 'Required key "CardGoal[spend]" has a null value in JSON.');
        assert(json.containsKey(r'period'), 'Required key "CardGoal[period]" is missing from JSON.');
        assert(json[r'period'] != null, 'Required key "CardGoal[period]" has a null value in JSON.');
        assert(json.containsKey(r'worth'), 'Required key "CardGoal[worth]" is missing from JSON.');
        return true;
      }());

      return CardGoal(
        kind: CardGoalKind.fromJson(json[r'kind'])!,
        label: mapValueOfType<String>(json, r'label')!,
        spend: mapValueOfType<int>(json, r'spend')!,
        period: CardGoalPeriod.fromJson(json[r'period'])!,
        worth: mapValueOfType<int>(json, r'worth'),
      );
    }
    return null;
  }

  static List<CardGoal> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardGoal>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardGoal.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CardGoal> mapFromJson(dynamic json) {
    final map = <String, CardGoal>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CardGoal.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CardGoal-objects as value to a dart map
  static Map<String, List<CardGoal>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CardGoal>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CardGoal.listFromJson(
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
    'label',
    'spend',
    'period',
    'worth',
  };
}
