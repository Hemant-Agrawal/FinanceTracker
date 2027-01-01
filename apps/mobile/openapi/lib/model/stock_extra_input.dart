//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class StockExtraInput {
  /// Returns a new [StockExtraInput] instance.
  StockExtraInput({
    required this.key,
    required this.entry,
  });

  String key;

  HandEntryInput entry;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is StockExtraInput && other.key == key && other.entry == entry;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (key.hashCode) + (entry.hashCode);

  @override
  String toString() => 'StockExtraInput[key=$key, entry=$entry]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'key'] = this.key;

    json[r'entry'] = this.entry;
    return json;
  }

  /// Returns a new [StockExtraInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static StockExtraInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'key'), 'Required key "StockExtraInput[key]" is missing from JSON.');
        assert(json[r'key'] != null, 'Required key "StockExtraInput[key]" has a null value in JSON.');
        assert(json.containsKey(r'entry'), 'Required key "StockExtraInput[entry]" is missing from JSON.');
        assert(json[r'entry'] != null, 'Required key "StockExtraInput[entry]" has a null value in JSON.');
        return true;
      }());

      return StockExtraInput(
        key: mapValueOfType<String>(json, r'key')!,
        entry: HandEntryInput.fromJson(json[r'entry'])!,
      );
    }
    return null;
  }

  static List<StockExtraInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <StockExtraInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = StockExtraInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, StockExtraInput> mapFromJson(dynamic json) {
    final map = <String, StockExtraInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = StockExtraInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of StockExtraInput-objects as value to a dart map
  static Map<String, List<StockExtraInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<StockExtraInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = StockExtraInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'key',
    'entry',
  };
}
