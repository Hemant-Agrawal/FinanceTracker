//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Change {
  /// Returns a new [Change] instance.
  Change({
    required this.field,
    required this.from,
    required this.to,
    this.currency,
  });

  String field;

  /// A text, a number, yes or no, a list of texts or numbers, or nothing.
  Object? from;

  /// A text, a number, yes or no, a list of texts or numbers, or nothing.
  Object? to;

  /// Of an amount. Missing for rupees.
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? currency;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Change && other.field == field && other.from == from && other.to == to && other.currency == currency;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (field.hashCode) +
      (from == null ? 0 : from!.hashCode) +
      (to == null ? 0 : to!.hashCode) +
      (currency == null ? 0 : currency!.hashCode);

  @override
  String toString() => 'Change[field=$field, from=$from, to=$to, currency=$currency]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'field'] = this.field;
    if (this.from != null) {
      json[r'from'] = this.from;
    } else {
      json[r'from'] = null;
    }
    if (this.to != null) {
      json[r'to'] = this.to;
    } else {
      json[r'to'] = null;
    }
    if (this.currency != null) {
      json[r'currency'] = this.currency;
    }
    return json;
  }

  /// Returns a new [Change] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Change? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'field'), 'Required key "Change[field]" is missing from JSON.');
        assert(json[r'field'] != null, 'Required key "Change[field]" has a null value in JSON.');
        assert(json.containsKey(r'from'), 'Required key "Change[from]" is missing from JSON.');
        assert(json.containsKey(r'to'), 'Required key "Change[to]" is missing from JSON.');
        return true;
      }());

      return Change(
        field: mapValueOfType<String>(json, r'field')!,
        from: mapValueOfType<Object>(json, r'from'),
        to: mapValueOfType<Object>(json, r'to'),
        currency: mapValueOfType<String>(json, r'currency'),
      );
    }
    return null;
  }

  static List<Change> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Change>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Change.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Change> mapFromJson(dynamic json) {
    final map = <String, Change>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Change.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Change-objects as value to a dart map
  static Map<String, List<Change>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Change>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Change.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'field',
    'from',
    'to',
  };
}
