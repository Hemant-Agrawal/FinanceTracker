//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class DematAccount {
  /// Returns a new [DematAccount] instance.
  DematAccount({
    required this.ending,
    required this.count,
    required this.value,
  });

  /// Last four characters of its number.
  String ending;

  int count;

  /// Whole paise, so 12550 is ₹125.50.
  int value;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DematAccount && other.ending == ending && other.count == count && other.value == value;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (ending.hashCode) + (count.hashCode) + (value.hashCode);

  @override
  String toString() => 'DematAccount[ending=$ending, count=$count, value=$value]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'ending'] = this.ending;

    json[r'count'] = this.count;

    json[r'value'] = this.value;
    return json;
  }

  /// Returns a new [DematAccount] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static DematAccount? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'ending'), 'Required key "DematAccount[ending]" is missing from JSON.');
        assert(json[r'ending'] != null, 'Required key "DematAccount[ending]" has a null value in JSON.');
        assert(json.containsKey(r'count'), 'Required key "DematAccount[count]" is missing from JSON.');
        assert(json[r'count'] != null, 'Required key "DematAccount[count]" has a null value in JSON.');
        assert(json.containsKey(r'value'), 'Required key "DematAccount[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "DematAccount[value]" has a null value in JSON.');
        return true;
      }());

      return DematAccount(
        ending: mapValueOfType<String>(json, r'ending')!,
        count: mapValueOfType<int>(json, r'count')!,
        value: mapValueOfType<int>(json, r'value')!,
      );
    }
    return null;
  }

  static List<DematAccount> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DematAccount>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DematAccount.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, DematAccount> mapFromJson(dynamic json) {
    final map = <String, DematAccount>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = DematAccount.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of DematAccount-objects as value to a dart map
  static Map<String, List<DematAccount>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<DematAccount>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = DematAccount.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'ending',
    'count',
    'value',
  };
}
