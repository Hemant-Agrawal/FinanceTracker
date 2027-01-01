//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SharedEntryInput {
  /// Returns a new [SharedEntryInput] instance.
  SharedEntryInput({
    required this.date,
    this.description,
    required this.amount,
    this.category,
    this.paidById,
    this.split,
    required this.accountId,
    this.transactionId,
    this.fromId,
    this.toId,
  });

  String date;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? description;

  /// Minimum value: 0
  /// Maximum value: 100000000000
  int amount;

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
  String? paidById;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  SplitInput? split;

  String? accountId;

  String? transactionId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? fromId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? toId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SharedEntryInput &&
          other.date == date &&
          other.description == description &&
          other.amount == amount &&
          other.category == category &&
          other.paidById == paidById &&
          other.split == split &&
          other.accountId == accountId &&
          other.transactionId == transactionId &&
          other.fromId == fromId &&
          other.toId == toId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) +
      (description == null ? 0 : description!.hashCode) +
      (amount.hashCode) +
      (category == null ? 0 : category!.hashCode) +
      (paidById == null ? 0 : paidById!.hashCode) +
      (split == null ? 0 : split!.hashCode) +
      (accountId == null ? 0 : accountId!.hashCode) +
      (transactionId == null ? 0 : transactionId!.hashCode) +
      (fromId == null ? 0 : fromId!.hashCode) +
      (toId == null ? 0 : toId!.hashCode);

  @override
  String toString() =>
      'SharedEntryInput[date=$date, description=$description, amount=$amount, category=$category, paidById=$paidById, split=$split, accountId=$accountId, transactionId=$transactionId, fromId=$fromId, toId=$toId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;
    if (this.description != null) {
      json[r'description'] = this.description;
    }

    json[r'amount'] = this.amount;
    if (this.category != null) {
      json[r'category'] = this.category;
    }
    if (this.paidById != null) {
      json[r'paidById'] = this.paidById;
    }
    if (this.split != null) {
      json[r'split'] = this.split;
    }
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    } else {
      json[r'accountId'] = null;
    }
    if (this.transactionId != null) {
      json[r'transactionId'] = this.transactionId;
    }
    if (this.fromId != null) {
      json[r'fromId'] = this.fromId;
    }
    if (this.toId != null) {
      json[r'toId'] = this.toId;
    }
    return json;
  }

  /// Returns a new [SharedEntryInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SharedEntryInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "SharedEntryInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "SharedEntryInput[date]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "SharedEntryInput[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "SharedEntryInput[amount]" has a null value in JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "SharedEntryInput[accountId]" is missing from JSON.');
        return true;
      }());

      return SharedEntryInput(
        date: mapValueOfType<String>(json, r'date')!,
        description: mapValueOfType<String>(json, r'description'),
        amount: mapValueOfType<int>(json, r'amount')!,
        category: mapValueOfType<String>(json, r'category'),
        paidById: mapValueOfType<String>(json, r'paidById'),
        split: SplitInput.fromJson(json[r'split']),
        accountId: mapValueOfType<String>(json, r'accountId'),
        transactionId: mapValueOfType<String>(json, r'transactionId'),
        fromId: mapValueOfType<String>(json, r'fromId'),
        toId: mapValueOfType<String>(json, r'toId'),
      );
    }
    return null;
  }

  static List<SharedEntryInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SharedEntryInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SharedEntryInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SharedEntryInput> mapFromJson(dynamic json) {
    final map = <String, SharedEntryInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SharedEntryInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SharedEntryInput-objects as value to a dart map
  static Map<String, List<SharedEntryInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SharedEntryInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SharedEntryInput.listFromJson(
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
    'amount',
    'accountId',
  };
}
