//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ReadRow {
  /// Returns a new [ReadRow] instance.
  ReadRow({
    required this.date,
    required this.description,
    required this.direction,
    required this.amount,
    required this.balance,
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  String description;

  MoneyDirection direction;

  /// In whole units as it is printed, such as 1234.50.
  String amount;

  String? balance;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReadRow &&
          other.date == date &&
          other.description == description &&
          other.direction == direction &&
          other.amount == amount &&
          other.balance == balance;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) +
      (description.hashCode) +
      (direction.hashCode) +
      (amount.hashCode) +
      (balance == null ? 0 : balance!.hashCode);

  @override
  String toString() =>
      'ReadRow[date=$date, description=$description, direction=$direction, amount=$amount, balance=$balance]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'description'] = this.description;

    json[r'direction'] = this.direction;

    json[r'amount'] = this.amount;
    if (this.balance != null) {
      json[r'balance'] = this.balance;
    } else {
      json[r'balance'] = null;
    }
    return json;
  }

  /// Returns a new [ReadRow] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ReadRow? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "ReadRow[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "ReadRow[date]" has a null value in JSON.');
        assert(json.containsKey(r'description'), 'Required key "ReadRow[description]" is missing from JSON.');
        assert(json[r'description'] != null, 'Required key "ReadRow[description]" has a null value in JSON.');
        assert(json.containsKey(r'direction'), 'Required key "ReadRow[direction]" is missing from JSON.');
        assert(json[r'direction'] != null, 'Required key "ReadRow[direction]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "ReadRow[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "ReadRow[amount]" has a null value in JSON.');
        assert(json.containsKey(r'balance'), 'Required key "ReadRow[balance]" is missing from JSON.');
        return true;
      }());

      return ReadRow(
        date: mapValueOfType<String>(json, r'date')!,
        description: mapValueOfType<String>(json, r'description')!,
        direction: MoneyDirection.fromJson(json[r'direction'])!,
        amount: mapValueOfType<String>(json, r'amount')!,
        balance: mapValueOfType<String>(json, r'balance'),
      );
    }
    return null;
  }

  static List<ReadRow> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ReadRow>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ReadRow.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ReadRow> mapFromJson(dynamic json) {
    final map = <String, ReadRow>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ReadRow.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ReadRow-objects as value to a dart map
  static Map<String, List<ReadRow>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ReadRow>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ReadRow.listFromJson(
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
    'description',
    'direction',
    'amount',
    'balance',
  };
}
