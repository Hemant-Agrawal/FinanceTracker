//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandoverPayment {
  /// Returns a new [HandoverPayment] instance.
  HandoverPayment({
    required this.name,
    required this.kind,
    required this.amount,
    required this.nextDue,
    required this.account,
  });

  String name;

  BillKind kind;

  /// Whole paise, so 12550 is ₹125.50.
  int? amount;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String nextDue;

  String account;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HandoverPayment &&
          other.name == name &&
          other.kind == kind &&
          other.amount == amount &&
          other.nextDue == nextDue &&
          other.account == account;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) +
      (kind.hashCode) +
      (amount == null ? 0 : amount!.hashCode) +
      (nextDue.hashCode) +
      (account.hashCode);

  @override
  String toString() => 'HandoverPayment[name=$name, kind=$kind, amount=$amount, nextDue=$nextDue, account=$account]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;
    if (this.amount != null) {
      json[r'amount'] = this.amount;
    } else {
      json[r'amount'] = null;
    }

    json[r'nextDue'] = this.nextDue;

    json[r'account'] = this.account;
    return json;
  }

  /// Returns a new [HandoverPayment] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandoverPayment? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "HandoverPayment[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "HandoverPayment[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "HandoverPayment[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "HandoverPayment[kind]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "HandoverPayment[amount]" is missing from JSON.');
        assert(json.containsKey(r'nextDue'), 'Required key "HandoverPayment[nextDue]" is missing from JSON.');
        assert(json[r'nextDue'] != null, 'Required key "HandoverPayment[nextDue]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "HandoverPayment[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "HandoverPayment[account]" has a null value in JSON.');
        return true;
      }());

      return HandoverPayment(
        name: mapValueOfType<String>(json, r'name')!,
        kind: BillKind.fromJson(json[r'kind'])!,
        amount: mapValueOfType<int>(json, r'amount'),
        nextDue: mapValueOfType<String>(json, r'nextDue')!,
        account: mapValueOfType<String>(json, r'account')!,
      );
    }
    return null;
  }

  static List<HandoverPayment> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandoverPayment>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandoverPayment.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandoverPayment> mapFromJson(dynamic json) {
    final map = <String, HandoverPayment>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandoverPayment.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandoverPayment-objects as value to a dart map
  static Map<String, List<HandoverPayment>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandoverPayment>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandoverPayment.listFromJson(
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
    'nextDue',
    'account',
  };
}
