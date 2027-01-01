//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CardValue {
  /// Returns a new [CardValue] instance.
  CardValue({
    required this.earned,
    required this.goals,
    required this.fee,
    required this.isFeeWaived,
    required this.net,
  });

  /// Worth of all rewards. Empty without rates.
  int? earned;

  /// Whole paise, so 12550 is ₹125.50.
  int goals;

  /// Whole paise, so 12550 is ₹125.50.
  int fee;

  bool isFeeWaived;

  /// Whole paise, so 12550 is ₹125.50.
  int net;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CardValue &&
          other.earned == earned &&
          other.goals == goals &&
          other.fee == fee &&
          other.isFeeWaived == isFeeWaived &&
          other.net == net;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (earned == null ? 0 : earned!.hashCode) +
      (goals.hashCode) +
      (fee.hashCode) +
      (isFeeWaived.hashCode) +
      (net.hashCode);

  @override
  String toString() => 'CardValue[earned=$earned, goals=$goals, fee=$fee, isFeeWaived=$isFeeWaived, net=$net]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.earned != null) {
      json[r'earned'] = this.earned;
    } else {
      json[r'earned'] = null;
    }

    json[r'goals'] = this.goals;

    json[r'fee'] = this.fee;

    json[r'isFeeWaived'] = this.isFeeWaived;

    json[r'net'] = this.net;
    return json;
  }

  /// Returns a new [CardValue] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CardValue? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'earned'), 'Required key "CardValue[earned]" is missing from JSON.');
        assert(json.containsKey(r'goals'), 'Required key "CardValue[goals]" is missing from JSON.');
        assert(json[r'goals'] != null, 'Required key "CardValue[goals]" has a null value in JSON.');
        assert(json.containsKey(r'fee'), 'Required key "CardValue[fee]" is missing from JSON.');
        assert(json[r'fee'] != null, 'Required key "CardValue[fee]" has a null value in JSON.');
        assert(json.containsKey(r'isFeeWaived'), 'Required key "CardValue[isFeeWaived]" is missing from JSON.');
        assert(json[r'isFeeWaived'] != null, 'Required key "CardValue[isFeeWaived]" has a null value in JSON.');
        assert(json.containsKey(r'net'), 'Required key "CardValue[net]" is missing from JSON.');
        assert(json[r'net'] != null, 'Required key "CardValue[net]" has a null value in JSON.');
        return true;
      }());

      return CardValue(
        earned: mapValueOfType<int>(json, r'earned'),
        goals: mapValueOfType<int>(json, r'goals')!,
        fee: mapValueOfType<int>(json, r'fee')!,
        isFeeWaived: mapValueOfType<bool>(json, r'isFeeWaived')!,
        net: mapValueOfType<int>(json, r'net')!,
      );
    }
    return null;
  }

  static List<CardValue> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardValue>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardValue.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CardValue> mapFromJson(dynamic json) {
    final map = <String, CardValue>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CardValue.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CardValue-objects as value to a dart map
  static Map<String, List<CardValue>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CardValue>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CardValue.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'earned',
    'goals',
    'fee',
    'isFeeWaived',
    'net',
  };
}
