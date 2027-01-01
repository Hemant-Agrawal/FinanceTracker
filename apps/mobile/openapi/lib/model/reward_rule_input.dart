//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class RewardRuleInput {
  /// Returns a new [RewardRuleInput] instance.
  RewardRuleInput({
    required this.earn,
    required this.per,
    required this.label,
    this.categories = const [],
    this.texts = const [],
    required this.cap,
    required this.baseAfterCap,
  });

  /// Minimum value: 0
  /// Maximum value: 1000000
  int earn;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int per;

  String label;

  List<String> categories;

  List<String> texts;

  /// Minimum value: 0
  /// Maximum value: 1000000000
  int? cap;

  bool baseAfterCap;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RewardRuleInput &&
          other.earn == earn &&
          other.per == per &&
          other.label == label &&
          _deepEquality.equals(other.categories, categories) &&
          _deepEquality.equals(other.texts, texts) &&
          other.cap == cap &&
          other.baseAfterCap == baseAfterCap;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (earn.hashCode) +
      (per.hashCode) +
      (label.hashCode) +
      (categories.hashCode) +
      (texts.hashCode) +
      (cap == null ? 0 : cap!.hashCode) +
      (baseAfterCap.hashCode);

  @override
  String toString() =>
      'RewardRuleInput[earn=$earn, per=$per, label=$label, categories=$categories, texts=$texts, cap=$cap, baseAfterCap=$baseAfterCap]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'earn'] = this.earn;

    json[r'per'] = this.per;

    json[r'label'] = this.label;

    json[r'categories'] = this.categories;

    json[r'texts'] = this.texts;
    if (this.cap != null) {
      json[r'cap'] = this.cap;
    } else {
      json[r'cap'] = null;
    }

    json[r'baseAfterCap'] = this.baseAfterCap;
    return json;
  }

  /// Returns a new [RewardRuleInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static RewardRuleInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'earn'), 'Required key "RewardRuleInput[earn]" is missing from JSON.');
        assert(json[r'earn'] != null, 'Required key "RewardRuleInput[earn]" has a null value in JSON.');
        assert(json.containsKey(r'per'), 'Required key "RewardRuleInput[per]" is missing from JSON.');
        assert(json[r'per'] != null, 'Required key "RewardRuleInput[per]" has a null value in JSON.');
        assert(json.containsKey(r'label'), 'Required key "RewardRuleInput[label]" is missing from JSON.');
        assert(json[r'label'] != null, 'Required key "RewardRuleInput[label]" has a null value in JSON.');
        assert(json.containsKey(r'categories'), 'Required key "RewardRuleInput[categories]" is missing from JSON.');
        assert(json[r'categories'] != null, 'Required key "RewardRuleInput[categories]" has a null value in JSON.');
        assert(json.containsKey(r'texts'), 'Required key "RewardRuleInput[texts]" is missing from JSON.');
        assert(json[r'texts'] != null, 'Required key "RewardRuleInput[texts]" has a null value in JSON.');
        assert(json.containsKey(r'cap'), 'Required key "RewardRuleInput[cap]" is missing from JSON.');
        assert(json.containsKey(r'baseAfterCap'), 'Required key "RewardRuleInput[baseAfterCap]" is missing from JSON.');
        assert(json[r'baseAfterCap'] != null, 'Required key "RewardRuleInput[baseAfterCap]" has a null value in JSON.');
        return true;
      }());

      return RewardRuleInput(
        earn: mapValueOfType<int>(json, r'earn')!,
        per: mapValueOfType<int>(json, r'per')!,
        label: mapValueOfType<String>(json, r'label')!,
        categories: json[r'categories'] is Iterable
            ? (json[r'categories'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        texts:
            json[r'texts'] is Iterable ? (json[r'texts'] as Iterable).cast<String>().toList(growable: false) : const [],
        cap: mapValueOfType<int>(json, r'cap'),
        baseAfterCap: mapValueOfType<bool>(json, r'baseAfterCap')!,
      );
    }
    return null;
  }

  static List<RewardRuleInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <RewardRuleInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = RewardRuleInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, RewardRuleInput> mapFromJson(dynamic json) {
    final map = <String, RewardRuleInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = RewardRuleInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of RewardRuleInput-objects as value to a dart map
  static Map<String, List<RewardRuleInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<RewardRuleInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = RewardRuleInput.listFromJson(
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
    'label',
    'categories',
    'texts',
    'cap',
    'baseAfterCap',
  };
}
