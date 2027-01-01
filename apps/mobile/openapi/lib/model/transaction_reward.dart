//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TransactionReward {
  /// Returns a new [TransactionReward] instance.
  TransactionReward({
    required this.kind,
    required this.amount,
    required this.worth,
  });

  RewardKind kind;

  /// Paise, or points.
  int amount;

  /// Whole paise, so 12550 is ₹125.50.
  int worth;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TransactionReward && other.kind == kind && other.amount == amount && other.worth == worth;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (kind.hashCode) + (amount.hashCode) + (worth.hashCode);

  @override
  String toString() => 'TransactionReward[kind=$kind, amount=$amount, worth=$worth]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'kind'] = this.kind;

    json[r'amount'] = this.amount;

    json[r'worth'] = this.worth;
    return json;
  }

  /// Returns a new [TransactionReward] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TransactionReward? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'kind'), 'Required key "TransactionReward[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "TransactionReward[kind]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "TransactionReward[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "TransactionReward[amount]" has a null value in JSON.');
        assert(json.containsKey(r'worth'), 'Required key "TransactionReward[worth]" is missing from JSON.');
        assert(json[r'worth'] != null, 'Required key "TransactionReward[worth]" has a null value in JSON.');
        return true;
      }());

      return TransactionReward(
        kind: RewardKind.fromJson(json[r'kind'])!,
        amount: mapValueOfType<int>(json, r'amount')!,
        worth: mapValueOfType<int>(json, r'worth')!,
      );
    }
    return null;
  }

  static List<TransactionReward> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TransactionReward>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TransactionReward.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TransactionReward> mapFromJson(dynamic json) {
    final map = <String, TransactionReward>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TransactionReward.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TransactionReward-objects as value to a dart map
  static Map<String, List<TransactionReward>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TransactionReward>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TransactionReward.listFromJson(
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
    'amount',
    'worth',
  };
}
