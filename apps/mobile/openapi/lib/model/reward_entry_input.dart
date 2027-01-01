//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class RewardEntryInput {
  /// Returns a new [RewardEntryInput] instance.
  RewardEntryInput({
    required this.date,
    required this.kind,
    required this.amount,
    required this.cycle,
    required this.expiresOn,
  });

  String date;

  RewardEntryKind kind;

  /// Minimum value: 0
  /// Maximum value: 1000000000
  int amount;

  String? cycle;

  String? expiresOn;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RewardEntryInput &&
          other.date == date &&
          other.kind == kind &&
          other.amount == amount &&
          other.cycle == cycle &&
          other.expiresOn == expiresOn;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) +
      (kind.hashCode) +
      (amount.hashCode) +
      (cycle == null ? 0 : cycle!.hashCode) +
      (expiresOn == null ? 0 : expiresOn!.hashCode);

  @override
  String toString() => 'RewardEntryInput[date=$date, kind=$kind, amount=$amount, cycle=$cycle, expiresOn=$expiresOn]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'kind'] = this.kind;

    json[r'amount'] = this.amount;
    if (this.cycle != null) {
      json[r'cycle'] = this.cycle;
    } else {
      json[r'cycle'] = null;
    }
    if (this.expiresOn != null) {
      json[r'expiresOn'] = this.expiresOn;
    } else {
      json[r'expiresOn'] = null;
    }
    return json;
  }

  /// Returns a new [RewardEntryInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static RewardEntryInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "RewardEntryInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "RewardEntryInput[date]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "RewardEntryInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "RewardEntryInput[kind]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "RewardEntryInput[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "RewardEntryInput[amount]" has a null value in JSON.');
        assert(json.containsKey(r'cycle'), 'Required key "RewardEntryInput[cycle]" is missing from JSON.');
        assert(json.containsKey(r'expiresOn'), 'Required key "RewardEntryInput[expiresOn]" is missing from JSON.');
        return true;
      }());

      return RewardEntryInput(
        date: mapValueOfType<String>(json, r'date')!,
        kind: RewardEntryKind.fromJson(json[r'kind'])!,
        amount: mapValueOfType<int>(json, r'amount')!,
        cycle: mapValueOfType<String>(json, r'cycle'),
        expiresOn: mapValueOfType<String>(json, r'expiresOn'),
      );
    }
    return null;
  }

  static List<RewardEntryInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <RewardEntryInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = RewardEntryInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, RewardEntryInput> mapFromJson(dynamic json) {
    final map = <String, RewardEntryInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = RewardEntryInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of RewardEntryInput-objects as value to a dart map
  static Map<String, List<RewardEntryInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<RewardEntryInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = RewardEntryInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'date',
    'kind',
    'amount',
    'cycle',
    'expiresOn',
  };
}
