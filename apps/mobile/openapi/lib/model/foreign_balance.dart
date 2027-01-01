//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ForeignBalance {
  /// Returns a new [ForeignBalance] instance.
  ForeignBalance({
    required this.currency,
    required this.decimals,
    required this.amount,
    required this.rate,
    required this.rateDate,
    required this.byHand,
  });

  /// Three letters, such as USD.
  String currency;

  /// How many decimals `amount` stands for: 2 for most, none for yen, 3 for Kuwaiti dinar.
  int decimals;

  /// Whole units of the smallest coin of the currency, see `decimals`.
  int amount;

  /// Rupees for one unit, times a million. ₹92.9 for a dollar is 92900000.
  int rate;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String rateDate;

  /// Whether someone typed the rate.
  bool byHand;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ForeignBalance &&
          other.currency == currency &&
          other.decimals == decimals &&
          other.amount == amount &&
          other.rate == rate &&
          other.rateDate == rateDate &&
          other.byHand == byHand;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (currency.hashCode) +
      (decimals.hashCode) +
      (amount.hashCode) +
      (rate.hashCode) +
      (rateDate.hashCode) +
      (byHand.hashCode);

  @override
  String toString() =>
      'ForeignBalance[currency=$currency, decimals=$decimals, amount=$amount, rate=$rate, rateDate=$rateDate, byHand=$byHand]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'currency'] = this.currency;

    json[r'decimals'] = this.decimals;

    json[r'amount'] = this.amount;

    json[r'rate'] = this.rate;

    json[r'rateDate'] = this.rateDate;

    json[r'byHand'] = this.byHand;
    return json;
  }

  /// Returns a new [ForeignBalance] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ForeignBalance? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'currency'), 'Required key "ForeignBalance[currency]" is missing from JSON.');
        assert(json[r'currency'] != null, 'Required key "ForeignBalance[currency]" has a null value in JSON.');
        assert(json.containsKey(r'decimals'), 'Required key "ForeignBalance[decimals]" is missing from JSON.');
        assert(json[r'decimals'] != null, 'Required key "ForeignBalance[decimals]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "ForeignBalance[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "ForeignBalance[amount]" has a null value in JSON.');
        assert(json.containsKey(r'rate'), 'Required key "ForeignBalance[rate]" is missing from JSON.');
        assert(json[r'rate'] != null, 'Required key "ForeignBalance[rate]" has a null value in JSON.');
        assert(json.containsKey(r'rateDate'), 'Required key "ForeignBalance[rateDate]" is missing from JSON.');
        assert(json[r'rateDate'] != null, 'Required key "ForeignBalance[rateDate]" has a null value in JSON.');
        assert(json.containsKey(r'byHand'), 'Required key "ForeignBalance[byHand]" is missing from JSON.');
        assert(json[r'byHand'] != null, 'Required key "ForeignBalance[byHand]" has a null value in JSON.');
        return true;
      }());

      return ForeignBalance(
        currency: mapValueOfType<String>(json, r'currency')!,
        decimals: mapValueOfType<int>(json, r'decimals')!,
        amount: mapValueOfType<int>(json, r'amount')!,
        rate: mapValueOfType<int>(json, r'rate')!,
        rateDate: mapValueOfType<String>(json, r'rateDate')!,
        byHand: mapValueOfType<bool>(json, r'byHand')!,
      );
    }
    return null;
  }

  static List<ForeignBalance> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ForeignBalance>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ForeignBalance.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ForeignBalance> mapFromJson(dynamic json) {
    final map = <String, ForeignBalance>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ForeignBalance.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ForeignBalance-objects as value to a dart map
  static Map<String, List<ForeignBalance>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ForeignBalance>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ForeignBalance.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'currency',
    'decimals',
    'amount',
    'rate',
    'rateDate',
    'byHand',
  };
}
