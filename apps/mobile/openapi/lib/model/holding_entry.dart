//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HoldingEntry {
  /// Returns a new [HoldingEntry] instance.
  HoldingEntry({
    required this.id,
    required this.date,
    required this.type,
    required this.text,
    required this.amount,
    required this.units,
    required this.price,
    required this.byHand,
  });

  String id;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  HoldingEntryType type;

  String text;

  /// Whole paise, so 12550 is ₹125.50.
  int? amount;

  /// In ten-thousandths, so 105000 is 10.5.
  int? units;

  /// Rupees in ten-thousandths, so 1505000 is ₹150.50.
  int? price;

  /// Added by hand, so it can be removed on its own.
  bool byHand;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HoldingEntry &&
          other.id == id &&
          other.date == date &&
          other.type == type &&
          other.text == text &&
          other.amount == amount &&
          other.units == units &&
          other.price == price &&
          other.byHand == byHand;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (date.hashCode) +
      (type.hashCode) +
      (text.hashCode) +
      (amount == null ? 0 : amount!.hashCode) +
      (units == null ? 0 : units!.hashCode) +
      (price == null ? 0 : price!.hashCode) +
      (byHand.hashCode);

  @override
  String toString() =>
      'HoldingEntry[id=$id, date=$date, type=$type, text=$text, amount=$amount, units=$units, price=$price, byHand=$byHand]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'date'] = this.date;

    json[r'type'] = this.type;

    json[r'text'] = this.text;
    if (this.amount != null) {
      json[r'amount'] = this.amount;
    } else {
      json[r'amount'] = null;
    }
    if (this.units != null) {
      json[r'units'] = this.units;
    } else {
      json[r'units'] = null;
    }
    if (this.price != null) {
      json[r'price'] = this.price;
    } else {
      json[r'price'] = null;
    }

    json[r'byHand'] = this.byHand;
    return json;
  }

  /// Returns a new [HoldingEntry] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HoldingEntry? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "HoldingEntry[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "HoldingEntry[id]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "HoldingEntry[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "HoldingEntry[date]" has a null value in JSON.');
        assert(json.containsKey(r'type'), 'Required key "HoldingEntry[type]" is missing from JSON.');
        assert(json[r'type'] != null, 'Required key "HoldingEntry[type]" has a null value in JSON.');
        assert(json.containsKey(r'text'), 'Required key "HoldingEntry[text]" is missing from JSON.');
        assert(json[r'text'] != null, 'Required key "HoldingEntry[text]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "HoldingEntry[amount]" is missing from JSON.');
        assert(json.containsKey(r'units'), 'Required key "HoldingEntry[units]" is missing from JSON.');
        assert(json.containsKey(r'price'), 'Required key "HoldingEntry[price]" is missing from JSON.');
        assert(json.containsKey(r'byHand'), 'Required key "HoldingEntry[byHand]" is missing from JSON.');
        assert(json[r'byHand'] != null, 'Required key "HoldingEntry[byHand]" has a null value in JSON.');
        return true;
      }());

      return HoldingEntry(
        id: mapValueOfType<String>(json, r'id')!,
        date: mapValueOfType<String>(json, r'date')!,
        type: HoldingEntryType.fromJson(json[r'type'])!,
        text: mapValueOfType<String>(json, r'text')!,
        amount: mapValueOfType<int>(json, r'amount'),
        units: mapValueOfType<int>(json, r'units'),
        price: mapValueOfType<int>(json, r'price'),
        byHand: mapValueOfType<bool>(json, r'byHand')!,
      );
    }
    return null;
  }

  static List<HoldingEntry> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HoldingEntry>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HoldingEntry.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HoldingEntry> mapFromJson(dynamic json) {
    final map = <String, HoldingEntry>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HoldingEntry.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HoldingEntry-objects as value to a dart map
  static Map<String, List<HoldingEntry>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HoldingEntry>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HoldingEntry.listFromJson(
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
    'type',
    'text',
    'amount',
    'units',
    'price',
    'byHand',
  };
}
