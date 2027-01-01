//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ReadResult {
  /// Returns a new [ReadResult] instance.
  ReadResult({
    this.rows = const [],
    required this.leftOut,
    this.doubts = const [],
  });

  List<ReadRow> rows;

  /// Lines that made no sense.
  int leftOut;

  /// Days with an amount that is not in the text that was sent.
  List<String> doubts;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReadResult &&
          _deepEquality.equals(other.rows, rows) &&
          other.leftOut == leftOut &&
          _deepEquality.equals(other.doubts, doubts);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (rows.hashCode) + (leftOut.hashCode) + (doubts.hashCode);

  @override
  String toString() => 'ReadResult[rows=$rows, leftOut=$leftOut, doubts=$doubts]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'rows'] = this.rows;

    json[r'leftOut'] = this.leftOut;

    json[r'doubts'] = this.doubts;
    return json;
  }

  /// Returns a new [ReadResult] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ReadResult? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'rows'), 'Required key "ReadResult[rows]" is missing from JSON.');
        assert(json[r'rows'] != null, 'Required key "ReadResult[rows]" has a null value in JSON.');
        assert(json.containsKey(r'leftOut'), 'Required key "ReadResult[leftOut]" is missing from JSON.');
        assert(json[r'leftOut'] != null, 'Required key "ReadResult[leftOut]" has a null value in JSON.');
        assert(json.containsKey(r'doubts'), 'Required key "ReadResult[doubts]" is missing from JSON.');
        assert(json[r'doubts'] != null, 'Required key "ReadResult[doubts]" has a null value in JSON.');
        return true;
      }());

      return ReadResult(
        rows: ReadRow.listFromJson(json[r'rows']),
        leftOut: mapValueOfType<int>(json, r'leftOut')!,
        doubts: json[r'doubts'] is Iterable
            ? (json[r'doubts'] as Iterable).cast<String>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<ReadResult> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ReadResult>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ReadResult.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ReadResult> mapFromJson(dynamic json) {
    final map = <String, ReadResult>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ReadResult.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ReadResult-objects as value to a dart map
  static Map<String, List<ReadResult>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ReadResult>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ReadResult.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'rows',
    'leftOut',
    'doubts',
  };
}
