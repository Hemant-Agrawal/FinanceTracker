//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CardBill {
  /// Returns a new [CardBill] instance.
  CardBill({
    required this.on_,
    required this.amount,
    required this.open,
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String on_;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  /// What is not paid yet.
  int open;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is CardBill && other.on_ == on_ && other.amount == amount && other.open == open;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (on_.hashCode) + (amount.hashCode) + (open.hashCode);

  @override
  String toString() => 'CardBill[on_=$on_, amount=$amount, open=$open]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'on'] = this.on_;

    json[r'amount'] = this.amount;

    json[r'open'] = this.open;
    return json;
  }

  /// Returns a new [CardBill] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CardBill? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'on'), 'Required key "CardBill[on]" is missing from JSON.');
        assert(json[r'on'] != null, 'Required key "CardBill[on]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "CardBill[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "CardBill[amount]" has a null value in JSON.');
        assert(json.containsKey(r'open'), 'Required key "CardBill[open]" is missing from JSON.');
        assert(json[r'open'] != null, 'Required key "CardBill[open]" has a null value in JSON.');
        return true;
      }());

      return CardBill(
        on_: mapValueOfType<String>(json, r'on')!,
        amount: mapValueOfType<int>(json, r'amount')!,
        open: mapValueOfType<int>(json, r'open')!,
      );
    }
    return null;
  }

  static List<CardBill> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardBill>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardBill.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CardBill> mapFromJson(dynamic json) {
    final map = <String, CardBill>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CardBill.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CardBill-objects as value to a dart map
  static Map<String, List<CardBill>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CardBill>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CardBill.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'on',
    'amount',
    'open',
  };
}
