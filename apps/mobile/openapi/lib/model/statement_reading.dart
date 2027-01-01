//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class StatementReading {
  /// Returns a new [StatementReading] instance.
  StatementReading({
    required this.status,
    this.doubts = const [],
    this.imports = const [],
  });

  ReadingStatus status;

  List<StatementDoubt> doubts;

  /// Imports of holdings, by their id. Keep the file with each.
  List<String> imports;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is StatementReading &&
          other.status == status &&
          _deepEquality.equals(other.doubts, doubts) &&
          _deepEquality.equals(other.imports, imports);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (status.hashCode) + (doubts.hashCode) + (imports.hashCode);

  @override
  String toString() => 'StatementReading[status=$status, doubts=$doubts, imports=$imports]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'status'] = this.status;

    json[r'doubts'] = this.doubts;

    json[r'imports'] = this.imports;
    return json;
  }

  /// Returns a new [StatementReading] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static StatementReading? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'status'), 'Required key "StatementReading[status]" is missing from JSON.');
        assert(json[r'status'] != null, 'Required key "StatementReading[status]" has a null value in JSON.');
        assert(json.containsKey(r'doubts'), 'Required key "StatementReading[doubts]" is missing from JSON.');
        assert(json[r'doubts'] != null, 'Required key "StatementReading[doubts]" has a null value in JSON.');
        assert(json.containsKey(r'imports'), 'Required key "StatementReading[imports]" is missing from JSON.');
        assert(json[r'imports'] != null, 'Required key "StatementReading[imports]" has a null value in JSON.');
        return true;
      }());

      return StatementReading(
        status: ReadingStatus.fromJson(json[r'status'])!,
        doubts: StatementDoubt.listFromJson(json[r'doubts']),
        imports: json[r'imports'] is Iterable
            ? (json[r'imports'] as Iterable).cast<String>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<StatementReading> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <StatementReading>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = StatementReading.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, StatementReading> mapFromJson(dynamic json) {
    final map = <String, StatementReading>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = StatementReading.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of StatementReading-objects as value to a dart map
  static Map<String, List<StatementReading>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<StatementReading>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = StatementReading.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'status',
    'doubts',
    'imports',
  };
}
