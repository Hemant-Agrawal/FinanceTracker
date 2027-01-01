//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ImportCheck {
  /// Returns a new [ImportCheck] instance.
  ImportCheck({
    required this.date,
    required this.bank,
    required this.app,
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  /// The balance the bank printed.
  int bank;

  /// What the app has that day without the new rows.
  int app;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is ImportCheck && other.date == date && other.bank == bank && other.app == app;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) + (bank.hashCode) + (app.hashCode);

  @override
  String toString() => 'ImportCheck[date=$date, bank=$bank, app=$app]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'bank'] = this.bank;

    json[r'app'] = this.app;
    return json;
  }

  /// Returns a new [ImportCheck] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ImportCheck? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "ImportCheck[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "ImportCheck[date]" has a null value in JSON.');
        assert(json.containsKey(r'bank'), 'Required key "ImportCheck[bank]" is missing from JSON.');
        assert(json[r'bank'] != null, 'Required key "ImportCheck[bank]" has a null value in JSON.');
        assert(json.containsKey(r'app'), 'Required key "ImportCheck[app]" is missing from JSON.');
        assert(json[r'app'] != null, 'Required key "ImportCheck[app]" has a null value in JSON.');
        return true;
      }());

      return ImportCheck(
        date: mapValueOfType<String>(json, r'date')!,
        bank: mapValueOfType<int>(json, r'bank')!,
        app: mapValueOfType<int>(json, r'app')!,
      );
    }
    return null;
  }

  static List<ImportCheck> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ImportCheck>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ImportCheck.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ImportCheck> mapFromJson(dynamic json) {
    final map = <String, ImportCheck>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ImportCheck.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ImportCheck-objects as value to a dart map
  static Map<String, List<ImportCheck>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ImportCheck>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ImportCheck.listFromJson(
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
    'bank',
    'app',
  };
}
