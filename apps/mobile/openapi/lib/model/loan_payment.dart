//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class LoanPayment {
  /// Returns a new [LoanPayment] instance.
  LoanPayment({
    required this.id,
    required this.date,
    required this.description,
    required this.amount,
    required this.kind,
    required this.canEdit,
  });

  String id;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  String description;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  LoanPaymentKind? kind;

  bool canEdit;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is LoanPayment &&
          other.id == id &&
          other.date == date &&
          other.description == description &&
          other.amount == amount &&
          other.kind == kind &&
          other.canEdit == canEdit;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (date.hashCode) +
      (description.hashCode) +
      (amount.hashCode) +
      (kind == null ? 0 : kind!.hashCode) +
      (canEdit.hashCode);

  @override
  String toString() =>
      'LoanPayment[id=$id, date=$date, description=$description, amount=$amount, kind=$kind, canEdit=$canEdit]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'date'] = this.date;

    json[r'description'] = this.description;

    json[r'amount'] = this.amount;
    if (this.kind != null) {
      json[r'kind'] = this.kind;
    } else {
      json[r'kind'] = null;
    }

    json[r'canEdit'] = this.canEdit;
    return json;
  }

  /// Returns a new [LoanPayment] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static LoanPayment? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "LoanPayment[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "LoanPayment[id]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "LoanPayment[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "LoanPayment[date]" has a null value in JSON.');
        assert(json.containsKey(r'description'), 'Required key "LoanPayment[description]" is missing from JSON.');
        assert(json[r'description'] != null, 'Required key "LoanPayment[description]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "LoanPayment[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "LoanPayment[amount]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "LoanPayment[kind]" is missing from JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "LoanPayment[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "LoanPayment[canEdit]" has a null value in JSON.');
        return true;
      }());

      return LoanPayment(
        id: mapValueOfType<String>(json, r'id')!,
        date: mapValueOfType<String>(json, r'date')!,
        description: mapValueOfType<String>(json, r'description')!,
        amount: mapValueOfType<int>(json, r'amount')!,
        kind: LoanPaymentKind.fromJson(json[r'kind']),
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
      );
    }
    return null;
  }

  static List<LoanPayment> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <LoanPayment>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = LoanPayment.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, LoanPayment> mapFromJson(dynamic json) {
    final map = <String, LoanPayment>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = LoanPayment.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of LoanPayment-objects as value to a dart map
  static Map<String, List<LoanPayment>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<LoanPayment>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = LoanPayment.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'date',
    'description',
    'amount',
    'kind',
    'canEdit',
  };
}
