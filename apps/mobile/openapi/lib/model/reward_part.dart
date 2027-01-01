//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class RewardPart {
  /// Returns a new [RewardPart] instance.
  RewardPart({
    required this.label,
    required this.spent,
    required this.earned,
    required this.cap,
  });

  String label;

  /// Whole paise, so 12550 is ₹125.50.
  int spent;

  /// Paise for cashback, or points.
  int earned;

  /// Paise for cashback, or points.
  int? cap;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RewardPart && other.label == label && other.spent == spent && other.earned == earned && other.cap == cap;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (label.hashCode) + (spent.hashCode) + (earned.hashCode) + (cap == null ? 0 : cap!.hashCode);

  @override
  String toString() => 'RewardPart[label=$label, spent=$spent, earned=$earned, cap=$cap]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'label'] = this.label;

    json[r'spent'] = this.spent;

    json[r'earned'] = this.earned;
    if (this.cap != null) {
      json[r'cap'] = this.cap;
    } else {
      json[r'cap'] = null;
    }
    return json;
  }

  /// Returns a new [RewardPart] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static RewardPart? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'label'), 'Required key "RewardPart[label]" is missing from JSON.');
        assert(json[r'label'] != null, 'Required key "RewardPart[label]" has a null value in JSON.');
        assert(json.containsKey(r'spent'), 'Required key "RewardPart[spent]" is missing from JSON.');
        assert(json[r'spent'] != null, 'Required key "RewardPart[spent]" has a null value in JSON.');
        assert(json.containsKey(r'earned'), 'Required key "RewardPart[earned]" is missing from JSON.');
        assert(json[r'earned'] != null, 'Required key "RewardPart[earned]" has a null value in JSON.');
        assert(json.containsKey(r'cap'), 'Required key "RewardPart[cap]" is missing from JSON.');
        return true;
      }());

      return RewardPart(
        label: mapValueOfType<String>(json, r'label')!,
        spent: mapValueOfType<int>(json, r'spent')!,
        earned: mapValueOfType<int>(json, r'earned')!,
        cap: mapValueOfType<int>(json, r'cap'),
      );
    }
    return null;
  }

  static List<RewardPart> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <RewardPart>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = RewardPart.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, RewardPart> mapFromJson(dynamic json) {
    final map = <String, RewardPart>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = RewardPart.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of RewardPart-objects as value to a dart map
  static Map<String, List<RewardPart>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<RewardPart>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = RewardPart.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'label',
    'spent',
    'earned',
    'cap',
  };
}
