//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CalendarMonth {
  /// Returns a new [CalendarMonth] instance.
  CalendarMonth({
    required this.month,
    this.days = const [],
    this.items = const [],
    this.ahead = const [],
    required this.everyday,
    required this.lowest,
    this.short = const [],
  });

  String month;

  List<CalendarDay> days;

  List<ExpectedItem> items;

  /// Every day from today to the end of the look ahead.
  List<DayBalance> ahead;

  /// Usual spending a day that no bill covers, in whole paise. Zero when it was left out.
  int everyday;

  DayBalance? lowest;

  /// Accounts that would go below zero.
  List<ShortAccount> short;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CalendarMonth &&
          other.month == month &&
          _deepEquality.equals(other.days, days) &&
          _deepEquality.equals(other.items, items) &&
          _deepEquality.equals(other.ahead, ahead) &&
          other.everyday == everyday &&
          other.lowest == lowest &&
          _deepEquality.equals(other.short, short);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (month.hashCode) +
      (days.hashCode) +
      (items.hashCode) +
      (ahead.hashCode) +
      (everyday.hashCode) +
      (lowest == null ? 0 : lowest!.hashCode) +
      (short.hashCode);

  @override
  String toString() =>
      'CalendarMonth[month=$month, days=$days, items=$items, ahead=$ahead, everyday=$everyday, lowest=$lowest, short=$short]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'month'] = this.month;

    json[r'days'] = this.days;

    json[r'items'] = this.items;

    json[r'ahead'] = this.ahead;

    json[r'everyday'] = this.everyday;
    if (this.lowest != null) {
      json[r'lowest'] = this.lowest;
    } else {
      json[r'lowest'] = null;
    }

    json[r'short'] = this.short;
    return json;
  }

  /// Returns a new [CalendarMonth] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CalendarMonth? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'month'), 'Required key "CalendarMonth[month]" is missing from JSON.');
        assert(json[r'month'] != null, 'Required key "CalendarMonth[month]" has a null value in JSON.');
        assert(json.containsKey(r'days'), 'Required key "CalendarMonth[days]" is missing from JSON.');
        assert(json[r'days'] != null, 'Required key "CalendarMonth[days]" has a null value in JSON.');
        assert(json.containsKey(r'items'), 'Required key "CalendarMonth[items]" is missing from JSON.');
        assert(json[r'items'] != null, 'Required key "CalendarMonth[items]" has a null value in JSON.');
        assert(json.containsKey(r'ahead'), 'Required key "CalendarMonth[ahead]" is missing from JSON.');
        assert(json[r'ahead'] != null, 'Required key "CalendarMonth[ahead]" has a null value in JSON.');
        assert(json.containsKey(r'everyday'), 'Required key "CalendarMonth[everyday]" is missing from JSON.');
        assert(json[r'everyday'] != null, 'Required key "CalendarMonth[everyday]" has a null value in JSON.');
        assert(json.containsKey(r'lowest'), 'Required key "CalendarMonth[lowest]" is missing from JSON.');
        assert(json.containsKey(r'short'), 'Required key "CalendarMonth[short]" is missing from JSON.');
        assert(json[r'short'] != null, 'Required key "CalendarMonth[short]" has a null value in JSON.');
        return true;
      }());

      return CalendarMonth(
        month: mapValueOfType<String>(json, r'month')!,
        days: CalendarDay.listFromJson(json[r'days']),
        items: ExpectedItem.listFromJson(json[r'items']),
        ahead: DayBalance.listFromJson(json[r'ahead']),
        everyday: mapValueOfType<int>(json, r'everyday')!,
        lowest: DayBalance.fromJson(json[r'lowest']),
        short: ShortAccount.listFromJson(json[r'short']),
      );
    }
    return null;
  }

  static List<CalendarMonth> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CalendarMonth>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CalendarMonth.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CalendarMonth> mapFromJson(dynamic json) {
    final map = <String, CalendarMonth>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CalendarMonth.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CalendarMonth-objects as value to a dart map
  static Map<String, List<CalendarMonth>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CalendarMonth>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CalendarMonth.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'month',
    'days',
    'items',
    'ahead',
    'everyday',
    'lowest',
    'short',
  };
}
