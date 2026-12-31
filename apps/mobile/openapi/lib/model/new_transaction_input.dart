//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class NewTransactionInput {
  /// Returns a new [NewTransactionInput] instance.
  NewTransactionInput({
    this.id,
    required this.type,
    required this.accountId,
    this.category,
    this.parts = const [],
    this.toAccountId,
    required this.amount,
    this.toAmount,
    this.worth,
    required this.date,
    required this.description,
    this.tags = const [],
    this.loanPayment,
    this.familyId,
  });

  /// Made by the app, as a UUID. Sending the same one again does not add the transaction twice.
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? id;

  EntryType type;

  /// Where the money comes from, or arrives for income.
  String accountId;

  /// Name of a category in the space of the account. For an expense or income.
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? category;

  /// Divides it over several categories. They have to add up to the amount.
  List<EntryPartInput> parts;

  /// Where moved money arrives. Only for a transfer.
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? toAccountId;

  /// Whole units of the smallest coin of the account, such as paise. Never negative.
  ///
  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int amount;

  /// What arrived, in the smallest coin of that account. Only when the two currencies differ.
  ///
  /// Minimum value: 0
  /// Maximum value: 1000000000000
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? toAmount;

  /// What it was worth in rupees, as whole paise. Only for an account in another currency.
  ///
  /// Minimum value: 0
  /// Maximum value: 1000000000000
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? worth;

  String date;

  String description;

  List<String> tags;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  LoanPaymentKind? loanPayment;

  /// The family it was paid for from an own account.
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? familyId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is NewTransactionInput &&
          other.id == id &&
          other.type == type &&
          other.accountId == accountId &&
          other.category == category &&
          _deepEquality.equals(other.parts, parts) &&
          other.toAccountId == toAccountId &&
          other.amount == amount &&
          other.toAmount == toAmount &&
          other.worth == worth &&
          other.date == date &&
          other.description == description &&
          _deepEquality.equals(other.tags, tags) &&
          other.loanPayment == loanPayment &&
          other.familyId == familyId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id == null ? 0 : id!.hashCode) +
      (type.hashCode) +
      (accountId.hashCode) +
      (category == null ? 0 : category!.hashCode) +
      (parts.hashCode) +
      (toAccountId == null ? 0 : toAccountId!.hashCode) +
      (amount.hashCode) +
      (toAmount == null ? 0 : toAmount!.hashCode) +
      (worth == null ? 0 : worth!.hashCode) +
      (date.hashCode) +
      (description.hashCode) +
      (tags.hashCode) +
      (loanPayment == null ? 0 : loanPayment!.hashCode) +
      (familyId == null ? 0 : familyId!.hashCode);

  @override
  String toString() =>
      'NewTransactionInput[id=$id, type=$type, accountId=$accountId, category=$category, parts=$parts, toAccountId=$toAccountId, amount=$amount, toAmount=$toAmount, worth=$worth, date=$date, description=$description, tags=$tags, loanPayment=$loanPayment, familyId=$familyId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.id != null) {
      json[r'id'] = this.id;
    } else {
      json[r'id'] = null;
    }
    json[r'type'] = this.type;
    json[r'accountId'] = this.accountId;
    if (this.category != null) {
      json[r'category'] = this.category;
    } else {
      json[r'category'] = null;
    }
    json[r'parts'] = this.parts;
    if (this.toAccountId != null) {
      json[r'toAccountId'] = this.toAccountId;
    } else {
      json[r'toAccountId'] = null;
    }
    json[r'amount'] = this.amount;
    if (this.toAmount != null) {
      json[r'toAmount'] = this.toAmount;
    } else {
      json[r'toAmount'] = null;
    }
    if (this.worth != null) {
      json[r'worth'] = this.worth;
    } else {
      json[r'worth'] = null;
    }
    json[r'date'] = this.date;
    json[r'description'] = this.description;
    json[r'tags'] = this.tags;
    if (this.loanPayment != null) {
      json[r'loanPayment'] = this.loanPayment;
    } else {
      json[r'loanPayment'] = null;
    }
    if (this.familyId != null) {
      json[r'familyId'] = this.familyId;
    } else {
      json[r'familyId'] = null;
    }
    return json;
  }

  /// Returns a new [NewTransactionInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static NewTransactionInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'type'), 'Required key "NewTransactionInput[type]" is missing from JSON.');
        assert(json[r'type'] != null, 'Required key "NewTransactionInput[type]" has a null value in JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "NewTransactionInput[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "NewTransactionInput[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "NewTransactionInput[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "NewTransactionInput[amount]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "NewTransactionInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "NewTransactionInput[date]" has a null value in JSON.');
        assert(
            json.containsKey(r'description'), 'Required key "NewTransactionInput[description]" is missing from JSON.');
        assert(
            json[r'description'] != null, 'Required key "NewTransactionInput[description]" has a null value in JSON.');
        return true;
      }());

      return NewTransactionInput(
        id: mapValueOfType<String>(json, r'id'),
        type: EntryType.fromJson(json[r'type'])!,
        accountId: mapValueOfType<String>(json, r'accountId')!,
        category: mapValueOfType<String>(json, r'category'),
        parts: EntryPartInput.listFromJson(json[r'parts']),
        toAccountId: mapValueOfType<String>(json, r'toAccountId'),
        amount: mapValueOfType<int>(json, r'amount')!,
        toAmount: mapValueOfType<int>(json, r'toAmount'),
        worth: mapValueOfType<int>(json, r'worth'),
        date: mapValueOfType<String>(json, r'date')!,
        description: mapValueOfType<String>(json, r'description')!,
        tags: json[r'tags'] is Iterable ? (json[r'tags'] as Iterable).cast<String>().toList(growable: false) : const [],
        loanPayment: LoanPaymentKind.fromJson(json[r'loanPayment']),
        familyId: mapValueOfType<String>(json, r'familyId'),
      );
    }
    return null;
  }

  static List<NewTransactionInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NewTransactionInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NewTransactionInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, NewTransactionInput> mapFromJson(dynamic json) {
    final map = <String, NewTransactionInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = NewTransactionInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of NewTransactionInput-objects as value to a dart map
  static Map<String, List<NewTransactionInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<NewTransactionInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = NewTransactionInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'type',
    'accountId',
    'amount',
    'date',
    'description',
  };
}
