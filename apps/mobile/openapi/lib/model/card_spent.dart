//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CardSpent {
  /// Returns a new [CardSpent] instance.
  CardSpent({
    required this.from,
    required this.to,
    required this.spent,
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String from;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String to;

  /// Whole paise, so 12550 is ₹125.50.
  int spent;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is CardSpent && other.from == from && other.to == to && other.spent == spent;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (from.hashCode) + (to.hashCode) + (spent.hashCode);

  @override
  String toString() => 'CardSpent[from=$from, to=$to, spent=$spent]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'from'] = this.from;

    json[r'to'] = this.to;

    json[r'spent'] = this.spent;
    return json;
  }

  /// Returns a new [CardSpent] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CardSpent? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'from'), 'Required key "CardSpent[from]" is missing from JSON.');
        assert(json[r'from'] != null, 'Required key "CardSpent[from]" has a null value in JSON.');
        assert(json.containsKey(r'to'), 'Required key "CardSpent[to]" is missing from JSON.');
        assert(json[r'to'] != null, 'Required key "CardSpent[to]" has a null value in JSON.');
        assert(json.containsKey(r'spent'), 'Required key "CardSpent[spent]" is missing from JSON.');
        assert(json[r'spent'] != null, 'Required key "CardSpent[spent]" has a null value in JSON.');
        return true;
      }());

      return CardSpent(
        from: mapValueOfType<String>(json, r'from')!,
        to: mapValueOfType<String>(json, r'to')!,
        spent: mapValueOfType<int>(json, r'spent')!,
      );
    }
    return null;
  }

  static List<CardSpent> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardSpent>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardSpent.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CardSpent> mapFromJson(dynamic json) {
    final map = <String, CardSpent>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CardSpent.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CardSpent-objects as value to a dart map
  static Map<String, List<CardSpent>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CardSpent>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CardSpent.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'from',
    'to',
    'spent',
  };
}
