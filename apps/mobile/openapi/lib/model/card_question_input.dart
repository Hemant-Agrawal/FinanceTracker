//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CardQuestionInput {
  /// Returns a new [CardQuestionInput] instance.
  CardQuestionInput({
    required this.card,
    required this.period,
    required this.space,
    required this.today,
    required this.compare,
  });

  CardQueryInput card;

  DashboardPeriod period;

  String space;

  String today;

  bool compare;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CardQuestionInput &&
          other.card == card &&
          other.period == period &&
          other.space == space &&
          other.today == today &&
          other.compare == compare;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (card.hashCode) + (period.hashCode) + (space.hashCode) + (today.hashCode) + (compare.hashCode);

  @override
  String toString() => 'CardQuestionInput[card=$card, period=$period, space=$space, today=$today, compare=$compare]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'card'] = this.card;

    json[r'period'] = this.period;

    json[r'space'] = this.space;

    json[r'today'] = this.today;

    json[r'compare'] = this.compare;
    return json;
  }

  /// Returns a new [CardQuestionInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CardQuestionInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'card'), 'Required key "CardQuestionInput[card]" is missing from JSON.');
        assert(json[r'card'] != null, 'Required key "CardQuestionInput[card]" has a null value in JSON.');
        assert(json.containsKey(r'period'), 'Required key "CardQuestionInput[period]" is missing from JSON.');
        assert(json[r'period'] != null, 'Required key "CardQuestionInput[period]" has a null value in JSON.');
        assert(json.containsKey(r'space'), 'Required key "CardQuestionInput[space]" is missing from JSON.');
        assert(json[r'space'] != null, 'Required key "CardQuestionInput[space]" has a null value in JSON.');
        assert(json.containsKey(r'today'), 'Required key "CardQuestionInput[today]" is missing from JSON.');
        assert(json[r'today'] != null, 'Required key "CardQuestionInput[today]" has a null value in JSON.');
        assert(json.containsKey(r'compare'), 'Required key "CardQuestionInput[compare]" is missing from JSON.');
        assert(json[r'compare'] != null, 'Required key "CardQuestionInput[compare]" has a null value in JSON.');
        return true;
      }());

      return CardQuestionInput(
        card: CardQueryInput.fromJson(json[r'card'])!,
        period: DashboardPeriod.fromJson(json[r'period'])!,
        space: mapValueOfType<String>(json, r'space')!,
        today: mapValueOfType<String>(json, r'today')!,
        compare: mapValueOfType<bool>(json, r'compare')!,
      );
    }
    return null;
  }

  static List<CardQuestionInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardQuestionInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardQuestionInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CardQuestionInput> mapFromJson(dynamic json) {
    final map = <String, CardQuestionInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CardQuestionInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CardQuestionInput-objects as value to a dart map
  static Map<String, List<CardQuestionInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CardQuestionInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CardQuestionInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'card',
    'period',
    'space',
    'today',
    'compare',
  };
}
