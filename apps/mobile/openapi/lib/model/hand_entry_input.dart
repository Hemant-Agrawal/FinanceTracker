//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandEntryInput {
  /// Returns a new [HandEntryInput] instance.
  HandEntryInput({
    required this.type,
    required this.date,
    this.units,
    this.price,
    this.from,
    this.to,
    this.amount,
  });

  /// One of buy, sell, split, bonus, payout.
  String type;

  String date;

  /// Minimum value: 0
  /// Maximum value: 10000000000000
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? units;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? price;

  /// Minimum value: 1
  /// Maximum value: 1000
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? from;

  /// Minimum value: 1
  /// Maximum value: 1000
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? to;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HandEntryInput &&
          other.type == type &&
          other.date == date &&
          other.units == units &&
          other.price == price &&
          other.from == from &&
          other.to == to &&
          other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (type.hashCode) +
      (date.hashCode) +
      (units == null ? 0 : units!.hashCode) +
      (price == null ? 0 : price!.hashCode) +
      (from == null ? 0 : from!.hashCode) +
      (to == null ? 0 : to!.hashCode) +
      (amount == null ? 0 : amount!.hashCode);

  @override
  String toString() =>
      'HandEntryInput[type=$type, date=$date, units=$units, price=$price, from=$from, to=$to, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'type'] = this.type;

    json[r'date'] = this.date;
    if (this.units != null) {
      json[r'units'] = this.units;
    }
    if (this.price != null) {
      json[r'price'] = this.price;
    }
    if (this.from != null) {
      json[r'from'] = this.from;
    }
    if (this.to != null) {
      json[r'to'] = this.to;
    }
    if (this.amount != null) {
      json[r'amount'] = this.amount;
    }
    return json;
  }

  /// Returns a new [HandEntryInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandEntryInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'type'), 'Required key "HandEntryInput[type]" is missing from JSON.');
        assert(json[r'type'] != null, 'Required key "HandEntryInput[type]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "HandEntryInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "HandEntryInput[date]" has a null value in JSON.');
        return true;
      }());

      return HandEntryInput(
        type: mapValueOfType<String>(json, r'type')!,
        date: mapValueOfType<String>(json, r'date')!,
        units: mapValueOfType<int>(json, r'units'),
        price: mapValueOfType<int>(json, r'price'),
        from: mapValueOfType<int>(json, r'from'),
        to: mapValueOfType<int>(json, r'to'),
        amount: mapValueOfType<int>(json, r'amount'),
      );
    }
    return null;
  }

  static List<HandEntryInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandEntryInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandEntryInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandEntryInput> mapFromJson(dynamic json) {
    final map = <String, HandEntryInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandEntryInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandEntryInput-objects as value to a dart map
  static Map<String, List<HandEntryInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandEntryInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandEntryInput.listFromJson(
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
    'date',
  };
}
