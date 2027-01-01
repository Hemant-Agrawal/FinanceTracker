//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class AssetValueInput {
  /// Returns a new [AssetValueInput] instance.
  AssetValueInput({
    required this.date,
    required this.value,
    required this.invested,
  });

  String date;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int value;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int? invested;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AssetValueInput && other.date == date && other.value == value && other.invested == invested;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) + (value.hashCode) + (invested == null ? 0 : invested!.hashCode);

  @override
  String toString() => 'AssetValueInput[date=$date, value=$value, invested=$invested]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'value'] = this.value;
    if (this.invested != null) {
      json[r'invested'] = this.invested;
    } else {
      json[r'invested'] = null;
    }
    return json;
  }

  /// Returns a new [AssetValueInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static AssetValueInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "AssetValueInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "AssetValueInput[date]" has a null value in JSON.');
        assert(json.containsKey(r'value'), 'Required key "AssetValueInput[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "AssetValueInput[value]" has a null value in JSON.');
        assert(json.containsKey(r'invested'), 'Required key "AssetValueInput[invested]" is missing from JSON.');
        return true;
      }());

      return AssetValueInput(
        date: mapValueOfType<String>(json, r'date')!,
        value: mapValueOfType<int>(json, r'value')!,
        invested: mapValueOfType<int>(json, r'invested'),
      );
    }
    return null;
  }

  static List<AssetValueInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AssetValueInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AssetValueInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, AssetValueInput> mapFromJson(dynamic json) {
    final map = <String, AssetValueInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = AssetValueInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of AssetValueInput-objects as value to a dart map
  static Map<String, List<AssetValueInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<AssetValueInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = AssetValueInput.listFromJson(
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
    'value',
    'invested',
  };
}
