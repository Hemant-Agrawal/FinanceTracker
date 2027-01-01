//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class DematItem {
  /// Returns a new [DematItem] instance.
  DematItem({
    required this.isin,
    required this.name,
    required this.units,
    required this.before,
    required this.value,
    required this.status,
  });

  String isin;

  String name;

  /// In ten-thousandths, so 105000 is 10.5.
  int units;

  /// In ten-thousandths, so 105000 is 10.5.
  int before;

  /// Whole paise, so 12550 is ₹125.50.
  int value;

  /// `differs`: the trades here lead to another number, so nothing is changed.
  DematStatus status;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DematItem &&
          other.isin == isin &&
          other.name == name &&
          other.units == units &&
          other.before == before &&
          other.value == value &&
          other.status == status;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (isin.hashCode) + (name.hashCode) + (units.hashCode) + (before.hashCode) + (value.hashCode) + (status.hashCode);

  @override
  String toString() => 'DematItem[isin=$isin, name=$name, units=$units, before=$before, value=$value, status=$status]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'isin'] = this.isin;

    json[r'name'] = this.name;

    json[r'units'] = this.units;

    json[r'before'] = this.before;

    json[r'value'] = this.value;

    json[r'status'] = this.status;
    return json;
  }

  /// Returns a new [DematItem] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static DematItem? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'isin'), 'Required key "DematItem[isin]" is missing from JSON.');
        assert(json[r'isin'] != null, 'Required key "DematItem[isin]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "DematItem[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "DematItem[name]" has a null value in JSON.');
        assert(json.containsKey(r'units'), 'Required key "DematItem[units]" is missing from JSON.');
        assert(json[r'units'] != null, 'Required key "DematItem[units]" has a null value in JSON.');
        assert(json.containsKey(r'before'), 'Required key "DematItem[before]" is missing from JSON.');
        assert(json[r'before'] != null, 'Required key "DematItem[before]" has a null value in JSON.');
        assert(json.containsKey(r'value'), 'Required key "DematItem[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "DematItem[value]" has a null value in JSON.');
        assert(json.containsKey(r'status'), 'Required key "DematItem[status]" is missing from JSON.');
        assert(json[r'status'] != null, 'Required key "DematItem[status]" has a null value in JSON.');
        return true;
      }());

      return DematItem(
        isin: mapValueOfType<String>(json, r'isin')!,
        name: mapValueOfType<String>(json, r'name')!,
        units: mapValueOfType<int>(json, r'units')!,
        before: mapValueOfType<int>(json, r'before')!,
        value: mapValueOfType<int>(json, r'value')!,
        status: DematStatus.fromJson(json[r'status'])!,
      );
    }
    return null;
  }

  static List<DematItem> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DematItem>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DematItem.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, DematItem> mapFromJson(dynamic json) {
    final map = <String, DematItem>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = DematItem.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of DematItem-objects as value to a dart map
  static Map<String, List<DematItem>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<DematItem>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = DematItem.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'isin',
    'name',
    'units',
    'before',
    'value',
    'status',
  };
}
