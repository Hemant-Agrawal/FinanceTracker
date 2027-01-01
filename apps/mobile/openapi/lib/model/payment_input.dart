//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PaymentInput {
  /// Returns a new [PaymentInput] instance.
  PaymentInput({
    required this.dueDate,
    this.transactionId,
    this.amount,
    this.date,
    this.accountId,
  });

  String dueDate;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? transactionId;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? amount;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? date;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? accountId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PaymentInput &&
          other.dueDate == dueDate &&
          other.transactionId == transactionId &&
          other.amount == amount &&
          other.date == date &&
          other.accountId == accountId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (dueDate.hashCode) +
      (transactionId == null ? 0 : transactionId!.hashCode) +
      (amount == null ? 0 : amount!.hashCode) +
      (date == null ? 0 : date!.hashCode) +
      (accountId == null ? 0 : accountId!.hashCode);

  @override
  String toString() =>
      'PaymentInput[dueDate=$dueDate, transactionId=$transactionId, amount=$amount, date=$date, accountId=$accountId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'dueDate'] = this.dueDate;
    if (this.transactionId != null) {
      json[r'transactionId'] = this.transactionId;
    }
    if (this.amount != null) {
      json[r'amount'] = this.amount;
    }
    if (this.date != null) {
      json[r'date'] = this.date;
    }
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    }
    return json;
  }

  /// Returns a new [PaymentInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PaymentInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'dueDate'), 'Required key "PaymentInput[dueDate]" is missing from JSON.');
        assert(json[r'dueDate'] != null, 'Required key "PaymentInput[dueDate]" has a null value in JSON.');
        return true;
      }());

      return PaymentInput(
        dueDate: mapValueOfType<String>(json, r'dueDate')!,
        transactionId: mapValueOfType<String>(json, r'transactionId'),
        amount: mapValueOfType<int>(json, r'amount'),
        date: mapValueOfType<String>(json, r'date'),
        accountId: mapValueOfType<String>(json, r'accountId'),
      );
    }
    return null;
  }

  static List<PaymentInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PaymentInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PaymentInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PaymentInput> mapFromJson(dynamic json) {
    final map = <String, PaymentInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PaymentInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PaymentInput-objects as value to a dart map
  static Map<String, List<PaymentInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PaymentInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PaymentInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'dueDate',
  };
}
