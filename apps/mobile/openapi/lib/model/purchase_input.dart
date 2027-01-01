//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PurchaseInput {
  /// Returns a new [PurchaseInput] instance.
  PurchaseInput({
    required this.accountId,
    required this.amount,
    required this.date,
    this.months = 1,
    required this.today,
  });

  String accountId;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int amount;

  String date;

  /// Minimum value: 1
  /// Maximum value: 12
  int months;

  String today;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PurchaseInput &&
          other.accountId == accountId &&
          other.amount == amount &&
          other.date == date &&
          other.months == months &&
          other.today == today;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId.hashCode) + (amount.hashCode) + (date.hashCode) + (months.hashCode) + (today.hashCode);

  @override
  String toString() => 'PurchaseInput[accountId=$accountId, amount=$amount, date=$date, months=$months, today=$today]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'accountId'] = this.accountId;

    json[r'amount'] = this.amount;

    json[r'date'] = this.date;

    json[r'months'] = this.months;

    json[r'today'] = this.today;
    return json;
  }

  /// Returns a new [PurchaseInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PurchaseInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'accountId'), 'Required key "PurchaseInput[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "PurchaseInput[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "PurchaseInput[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "PurchaseInput[amount]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "PurchaseInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "PurchaseInput[date]" has a null value in JSON.');
        assert(json.containsKey(r'today'), 'Required key "PurchaseInput[today]" is missing from JSON.');
        assert(json[r'today'] != null, 'Required key "PurchaseInput[today]" has a null value in JSON.');
        return true;
      }());

      return PurchaseInput(
        accountId: mapValueOfType<String>(json, r'accountId')!,
        amount: mapValueOfType<int>(json, r'amount')!,
        date: mapValueOfType<String>(json, r'date')!,
        months: mapValueOfType<int>(json, r'months') ?? 1,
        today: mapValueOfType<String>(json, r'today')!,
      );
    }
    return null;
  }

  static List<PurchaseInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PurchaseInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PurchaseInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PurchaseInput> mapFromJson(dynamic json) {
    final map = <String, PurchaseInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PurchaseInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PurchaseInput-objects as value to a dart map
  static Map<String, List<PurchaseInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PurchaseInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PurchaseInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'accountId',
    'amount',
    'date',
    'today',
  };
}
