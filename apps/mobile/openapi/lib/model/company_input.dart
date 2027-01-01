//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CompanyInput {
  /// Returns a new [CompanyInput] instance.
  CompanyInput({
    this.people = const [],
    this.contactIds = const [],
  });

  List<String> people;

  List<String> contactIds;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CompanyInput &&
          _deepEquality.equals(other.people, people) &&
          _deepEquality.equals(other.contactIds, contactIds);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (people.hashCode) + (contactIds.hashCode);

  @override
  String toString() => 'CompanyInput[people=$people, contactIds=$contactIds]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'people'] = this.people;

    if (this.contactIds.isNotEmpty) json[r'contactIds'] = this.contactIds;
    return json;
  }

  /// Returns a new [CompanyInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CompanyInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'people'), 'Required key "CompanyInput[people]" is missing from JSON.');
        assert(json[r'people'] != null, 'Required key "CompanyInput[people]" has a null value in JSON.');
        return true;
      }());

      return CompanyInput(
        people: json[r'people'] is Iterable
            ? (json[r'people'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        contactIds: json[r'contactIds'] is Iterable
            ? (json[r'contactIds'] as Iterable).cast<String>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<CompanyInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CompanyInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CompanyInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CompanyInput> mapFromJson(dynamic json) {
    final map = <String, CompanyInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CompanyInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CompanyInput-objects as value to a dart map
  static Map<String, List<CompanyInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CompanyInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CompanyInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'people',
  };
}
