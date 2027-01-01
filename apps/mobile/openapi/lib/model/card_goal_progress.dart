//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CardGoalProgress {
  /// Returns a new [CardGoalProgress] instance.
  CardGoalProgress({
    required this.kind,
    required this.label,
    required this.spend,
    required this.period,
    required this.worth,
    required this.from,
    required this.to,
    required this.spent,
    required this.left,
    required this.isReached,
  });

  CardGoalKind kind;

  /// Can be empty for the fee.
  String label;

  /// Whole paise, so 12550 is ₹125.50.
  int spend;

  CardGoalPeriod period;

  /// Whole paise, so 12550 is ₹125.50.
  int? worth;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String from;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String to;

  /// Whole paise, so 12550 is ₹125.50.
  int spent;

  /// Whole paise, so 12550 is ₹125.50.
  int left;

  bool isReached;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CardGoalProgress &&
          other.kind == kind &&
          other.label == label &&
          other.spend == spend &&
          other.period == period &&
          other.worth == worth &&
          other.from == from &&
          other.to == to &&
          other.spent == spent &&
          other.left == left &&
          other.isReached == isReached;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (kind.hashCode) +
      (label.hashCode) +
      (spend.hashCode) +
      (period.hashCode) +
      (worth == null ? 0 : worth!.hashCode) +
      (from.hashCode) +
      (to.hashCode) +
      (spent.hashCode) +
      (left.hashCode) +
      (isReached.hashCode);

  @override
  String toString() =>
      'CardGoalProgress[kind=$kind, label=$label, spend=$spend, period=$period, worth=$worth, from=$from, to=$to, spent=$spent, left=$left, isReached=$isReached]';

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

    json[r'from'] = this.from;

    json[r'to'] = this.to;

    json[r'spent'] = this.spent;

    json[r'left'] = this.left;

    json[r'isReached'] = this.isReached;
    return json;
  }

  /// Returns a new [CardGoalProgress] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CardGoalProgress? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'kind'), 'Required key "CardGoalProgress[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "CardGoalProgress[kind]" has a null value in JSON.');
        assert(json.containsKey(r'label'), 'Required key "CardGoalProgress[label]" is missing from JSON.');
        assert(json[r'label'] != null, 'Required key "CardGoalProgress[label]" has a null value in JSON.');
        assert(json.containsKey(r'spend'), 'Required key "CardGoalProgress[spend]" is missing from JSON.');
        assert(json[r'spend'] != null, 'Required key "CardGoalProgress[spend]" has a null value in JSON.');
        assert(json.containsKey(r'period'), 'Required key "CardGoalProgress[period]" is missing from JSON.');
        assert(json[r'period'] != null, 'Required key "CardGoalProgress[period]" has a null value in JSON.');
        assert(json.containsKey(r'worth'), 'Required key "CardGoalProgress[worth]" is missing from JSON.');
        assert(json.containsKey(r'from'), 'Required key "CardGoalProgress[from]" is missing from JSON.');
        assert(json[r'from'] != null, 'Required key "CardGoalProgress[from]" has a null value in JSON.');
        assert(json.containsKey(r'to'), 'Required key "CardGoalProgress[to]" is missing from JSON.');
        assert(json[r'to'] != null, 'Required key "CardGoalProgress[to]" has a null value in JSON.');
        assert(json.containsKey(r'spent'), 'Required key "CardGoalProgress[spent]" is missing from JSON.');
        assert(json[r'spent'] != null, 'Required key "CardGoalProgress[spent]" has a null value in JSON.');
        assert(json.containsKey(r'left'), 'Required key "CardGoalProgress[left]" is missing from JSON.');
        assert(json[r'left'] != null, 'Required key "CardGoalProgress[left]" has a null value in JSON.');
        assert(json.containsKey(r'isReached'), 'Required key "CardGoalProgress[isReached]" is missing from JSON.');
        assert(json[r'isReached'] != null, 'Required key "CardGoalProgress[isReached]" has a null value in JSON.');
        return true;
      }());

      return CardGoalProgress(
        kind: CardGoalKind.fromJson(json[r'kind'])!,
        label: mapValueOfType<String>(json, r'label')!,
        spend: mapValueOfType<int>(json, r'spend')!,
        period: CardGoalPeriod.fromJson(json[r'period'])!,
        worth: mapValueOfType<int>(json, r'worth'),
        from: mapValueOfType<String>(json, r'from')!,
        to: mapValueOfType<String>(json, r'to')!,
        spent: mapValueOfType<int>(json, r'spent')!,
        left: mapValueOfType<int>(json, r'left')!,
        isReached: mapValueOfType<bool>(json, r'isReached')!,
      );
    }
    return null;
  }

  static List<CardGoalProgress> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardGoalProgress>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardGoalProgress.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CardGoalProgress> mapFromJson(dynamic json) {
    final map = <String, CardGoalProgress>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CardGoalProgress.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CardGoalProgress-objects as value to a dart map
  static Map<String, List<CardGoalProgress>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CardGoalProgress>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CardGoalProgress.listFromJson(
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
    'from',
    'to',
    'spent',
    'left',
    'isReached',
  };
}
