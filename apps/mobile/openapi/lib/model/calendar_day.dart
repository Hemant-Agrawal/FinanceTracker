//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CalendarDay {
  /// Returns a new [CalendarDay] instance.
  CalendarDay({
    required this.date,
    required this.spent,
    required this.received,
    required this.balance,
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  /// Whole paise, up to today. Negative when more came back than went out.
  int spent;

  /// Whole paise, so 12550 is ₹125.50.
  int received;

  /// Whole paise at the end of the day, from today on.
  int? balance;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CalendarDay &&
          other.date == date &&
          other.spent == spent &&
          other.received == received &&
          other.balance == balance;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) + (spent.hashCode) + (received.hashCode) + (balance == null ? 0 : balance!.hashCode);

  @override
  String toString() => 'CalendarDay[date=$date, spent=$spent, received=$received, balance=$balance]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'spent'] = this.spent;

    json[r'received'] = this.received;
    if (this.balance != null) {
      json[r'balance'] = this.balance;
    } else {
      json[r'balance'] = null;
    }
    return json;
  }

  /// Returns a new [CalendarDay] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CalendarDay? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "CalendarDay[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "CalendarDay[date]" has a null value in JSON.');
        assert(json.containsKey(r'spent'), 'Required key "CalendarDay[spent]" is missing from JSON.');
        assert(json[r'spent'] != null, 'Required key "CalendarDay[spent]" has a null value in JSON.');
        assert(json.containsKey(r'received'), 'Required key "CalendarDay[received]" is missing from JSON.');
        assert(json[r'received'] != null, 'Required key "CalendarDay[received]" has a null value in JSON.');
        assert(json.containsKey(r'balance'), 'Required key "CalendarDay[balance]" is missing from JSON.');
        return true;
      }());

      return CalendarDay(
        date: mapValueOfType<String>(json, r'date')!,
        spent: mapValueOfType<int>(json, r'spent')!,
        received: mapValueOfType<int>(json, r'received')!,
        balance: mapValueOfType<int>(json, r'balance'),
      );
    }
    return null;
  }

  static List<CalendarDay> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CalendarDay>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CalendarDay.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CalendarDay> mapFromJson(dynamic json) {
    final map = <String, CalendarDay>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CalendarDay.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CalendarDay-objects as value to a dart map
  static Map<String, List<CalendarDay>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CalendarDay>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CalendarDay.listFromJson(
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
    'spent',
    'received',
    'balance',
  };
}
