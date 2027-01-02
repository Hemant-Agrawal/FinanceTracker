//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class BillInput {
  /// Returns a new [BillInput] instance.
  BillInput({
    required this.name,
    required this.kind,
    required this.amount,
    required this.accountId,
    this.category,
    this.toAccountId,
    this.toNewAccount,
    required this.frequency,
    required this.nextDue,
    this.endDate,
    required this.remindDaysBefore,
    this.responsibleId,
  });

  String name;

  BillKind kind;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int amount;

  String accountId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? category;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? toAccountId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? toNewAccount;

  Frequency frequency;

  String nextDue;

  String? endDate;

  /// Minimum value: 0
  /// Maximum value: 30
  int remindDaysBefore;

  String? responsibleId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BillInput &&
          other.name == name &&
          other.kind == kind &&
          other.amount == amount &&
          other.accountId == accountId &&
          other.category == category &&
          other.toAccountId == toAccountId &&
          other.toNewAccount == toNewAccount &&
          other.frequency == frequency &&
          other.nextDue == nextDue &&
          other.endDate == endDate &&
          other.remindDaysBefore == remindDaysBefore &&
          other.responsibleId == responsibleId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) +
      (kind.hashCode) +
      (amount.hashCode) +
      (accountId.hashCode) +
      (category == null ? 0 : category!.hashCode) +
      (toAccountId == null ? 0 : toAccountId!.hashCode) +
      (toNewAccount == null ? 0 : toNewAccount!.hashCode) +
      (frequency.hashCode) +
      (nextDue.hashCode) +
      (endDate == null ? 0 : endDate!.hashCode) +
      (remindDaysBefore.hashCode) +
      (responsibleId == null ? 0 : responsibleId!.hashCode);

  @override
  String toString() =>
      'BillInput[name=$name, kind=$kind, amount=$amount, accountId=$accountId, category=$category, toAccountId=$toAccountId, toNewAccount=$toNewAccount, frequency=$frequency, nextDue=$nextDue, endDate=$endDate, remindDaysBefore=$remindDaysBefore, responsibleId=$responsibleId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;

    json[r'amount'] = this.amount;

    json[r'accountId'] = this.accountId;
    if (this.category != null) {
      json[r'category'] = this.category;
    }
    if (this.toAccountId != null) {
      json[r'toAccountId'] = this.toAccountId;
    }
    if (this.toNewAccount != null) {
      json[r'toNewAccount'] = this.toNewAccount;
    }

    json[r'frequency'] = this.frequency;

    json[r'nextDue'] = this.nextDue;
    if (this.endDate != null) {
      json[r'endDate'] = this.endDate;
    }

    json[r'remindDaysBefore'] = this.remindDaysBefore;
    if (this.responsibleId != null) {
      json[r'responsibleId'] = this.responsibleId;
    }
    return json;
  }

  /// Returns a new [BillInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static BillInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "BillInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "BillInput[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "BillInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "BillInput[kind]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "BillInput[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "BillInput[amount]" has a null value in JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "BillInput[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "BillInput[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'frequency'), 'Required key "BillInput[frequency]" is missing from JSON.');
        assert(json[r'frequency'] != null, 'Required key "BillInput[frequency]" has a null value in JSON.');
        assert(json.containsKey(r'nextDue'), 'Required key "BillInput[nextDue]" is missing from JSON.');
        assert(json[r'nextDue'] != null, 'Required key "BillInput[nextDue]" has a null value in JSON.');
        assert(
            json.containsKey(r'remindDaysBefore'), 'Required key "BillInput[remindDaysBefore]" is missing from JSON.');
        assert(
            json[r'remindDaysBefore'] != null, 'Required key "BillInput[remindDaysBefore]" has a null value in JSON.');
        return true;
      }());

      return BillInput(
        name: mapValueOfType<String>(json, r'name')!,
        kind: BillKind.fromJson(json[r'kind'])!,
        amount: mapValueOfType<int>(json, r'amount')!,
        accountId: mapValueOfType<String>(json, r'accountId')!,
        category: mapValueOfType<String>(json, r'category'),
        toAccountId: mapValueOfType<String>(json, r'toAccountId'),
        toNewAccount: mapValueOfType<String>(json, r'toNewAccount'),
        frequency: Frequency.fromJson(json[r'frequency'])!,
        nextDue: mapValueOfType<String>(json, r'nextDue')!,
        endDate: mapValueOfType<String>(json, r'endDate'),
        remindDaysBefore: mapValueOfType<int>(json, r'remindDaysBefore')!,
        responsibleId: mapValueOfType<String>(json, r'responsibleId'),
      );
    }
    return null;
  }

  static List<BillInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <BillInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = BillInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, BillInput> mapFromJson(dynamic json) {
    final map = <String, BillInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = BillInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of BillInput-objects as value to a dart map
  static Map<String, List<BillInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<BillInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = BillInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'name',
    'kind',
    'amount',
    'accountId',
    'frequency',
    'nextDue',
    'remindDaysBefore',
  };
}
