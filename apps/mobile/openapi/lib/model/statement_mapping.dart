//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class StatementMapping {
  /// Returns a new [StatementMapping] instance.
  StatementMapping({
    required this.headerLine,
    required this.date,
    required this.dateOrder,
    required this.description,
    required this.moneyOut,
    required this.moneyIn,
    required this.amount,
    required this.direction,
    required this.spendingIsPositive,
    required this.balance,
  });

  /// Minimum value: 0
  /// Maximum value: 1000
  int headerLine;

  /// Minimum value: 0
  /// Maximum value: 200
  int date;

  DateOrder dateOrder;

  /// Minimum value: 0
  /// Maximum value: 200
  int description;

  /// Minimum value: 0
  /// Maximum value: 200
  int? moneyOut;

  /// Minimum value: 0
  /// Maximum value: 200
  int? moneyIn;

  /// Minimum value: 0
  /// Maximum value: 200
  int? amount;

  /// Minimum value: 0
  /// Maximum value: 200
  int? direction;

  bool spendingIsPositive;

  /// Minimum value: 0
  /// Maximum value: 200
  int? balance;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is StatementMapping &&
          other.headerLine == headerLine &&
          other.date == date &&
          other.dateOrder == dateOrder &&
          other.description == description &&
          other.moneyOut == moneyOut &&
          other.moneyIn == moneyIn &&
          other.amount == amount &&
          other.direction == direction &&
          other.spendingIsPositive == spendingIsPositive &&
          other.balance == balance;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (headerLine.hashCode) +
      (date.hashCode) +
      (dateOrder.hashCode) +
      (description.hashCode) +
      (moneyOut == null ? 0 : moneyOut!.hashCode) +
      (moneyIn == null ? 0 : moneyIn!.hashCode) +
      (amount == null ? 0 : amount!.hashCode) +
      (direction == null ? 0 : direction!.hashCode) +
      (spendingIsPositive.hashCode) +
      (balance == null ? 0 : balance!.hashCode);

  @override
  String toString() =>
      'StatementMapping[headerLine=$headerLine, date=$date, dateOrder=$dateOrder, description=$description, moneyOut=$moneyOut, moneyIn=$moneyIn, amount=$amount, direction=$direction, spendingIsPositive=$spendingIsPositive, balance=$balance]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'headerLine'] = this.headerLine;

    json[r'date'] = this.date;

    json[r'dateOrder'] = this.dateOrder;

    json[r'description'] = this.description;
    if (this.moneyOut != null) {
      json[r'moneyOut'] = this.moneyOut;
    } else {
      json[r'moneyOut'] = null;
    }
    if (this.moneyIn != null) {
      json[r'moneyIn'] = this.moneyIn;
    } else {
      json[r'moneyIn'] = null;
    }
    if (this.amount != null) {
      json[r'amount'] = this.amount;
    } else {
      json[r'amount'] = null;
    }
    if (this.direction != null) {
      json[r'direction'] = this.direction;
    } else {
      json[r'direction'] = null;
    }

    json[r'spendingIsPositive'] = this.spendingIsPositive;
    if (this.balance != null) {
      json[r'balance'] = this.balance;
    } else {
      json[r'balance'] = null;
    }
    return json;
  }

  /// Returns a new [StatementMapping] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static StatementMapping? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'headerLine'), 'Required key "StatementMapping[headerLine]" is missing from JSON.');
        assert(json[r'headerLine'] != null, 'Required key "StatementMapping[headerLine]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "StatementMapping[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "StatementMapping[date]" has a null value in JSON.');
        assert(json.containsKey(r'dateOrder'), 'Required key "StatementMapping[dateOrder]" is missing from JSON.');
        assert(json[r'dateOrder'] != null, 'Required key "StatementMapping[dateOrder]" has a null value in JSON.');
        assert(json.containsKey(r'description'), 'Required key "StatementMapping[description]" is missing from JSON.');
        assert(json[r'description'] != null, 'Required key "StatementMapping[description]" has a null value in JSON.');
        assert(json.containsKey(r'moneyOut'), 'Required key "StatementMapping[moneyOut]" is missing from JSON.');
        assert(json.containsKey(r'moneyIn'), 'Required key "StatementMapping[moneyIn]" is missing from JSON.');
        assert(json.containsKey(r'amount'), 'Required key "StatementMapping[amount]" is missing from JSON.');
        assert(json.containsKey(r'direction'), 'Required key "StatementMapping[direction]" is missing from JSON.');
        assert(json.containsKey(r'spendingIsPositive'),
            'Required key "StatementMapping[spendingIsPositive]" is missing from JSON.');
        assert(json[r'spendingIsPositive'] != null,
            'Required key "StatementMapping[spendingIsPositive]" has a null value in JSON.');
        assert(json.containsKey(r'balance'), 'Required key "StatementMapping[balance]" is missing from JSON.');
        return true;
      }());

      return StatementMapping(
        headerLine: mapValueOfType<int>(json, r'headerLine')!,
        date: mapValueOfType<int>(json, r'date')!,
        dateOrder: DateOrder.fromJson(json[r'dateOrder'])!,
        description: mapValueOfType<int>(json, r'description')!,
        moneyOut: mapValueOfType<int>(json, r'moneyOut'),
        moneyIn: mapValueOfType<int>(json, r'moneyIn'),
        amount: mapValueOfType<int>(json, r'amount'),
        direction: mapValueOfType<int>(json, r'direction'),
        spendingIsPositive: mapValueOfType<bool>(json, r'spendingIsPositive')!,
        balance: mapValueOfType<int>(json, r'balance'),
      );
    }
    return null;
  }

  static List<StatementMapping> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <StatementMapping>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = StatementMapping.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, StatementMapping> mapFromJson(dynamic json) {
    final map = <String, StatementMapping>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = StatementMapping.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of StatementMapping-objects as value to a dart map
  static Map<String, List<StatementMapping>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<StatementMapping>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = StatementMapping.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'headerLine',
    'date',
    'dateOrder',
    'description',
    'moneyOut',
    'moneyIn',
    'amount',
    'direction',
    'spendingIsPositive',
    'balance',
  };
}
