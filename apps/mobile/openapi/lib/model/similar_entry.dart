//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SimilarEntry {
  /// Returns a new [SimilarEntry] instance.
  SimilarEntry({
    required this.transactionId,
    required this.date,
    required this.description,
  });

  String transactionId;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  String description;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SimilarEntry &&
          other.transactionId == transactionId &&
          other.date == date &&
          other.description == description;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (transactionId.hashCode) + (date.hashCode) + (description.hashCode);

  @override
  String toString() => 'SimilarEntry[transactionId=$transactionId, date=$date, description=$description]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'transactionId'] = this.transactionId;

    json[r'date'] = this.date;

    json[r'description'] = this.description;
    return json;
  }

  /// Returns a new [SimilarEntry] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SimilarEntry? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'transactionId'), 'Required key "SimilarEntry[transactionId]" is missing from JSON.');
        assert(json[r'transactionId'] != null, 'Required key "SimilarEntry[transactionId]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "SimilarEntry[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "SimilarEntry[date]" has a null value in JSON.');
        assert(json.containsKey(r'description'), 'Required key "SimilarEntry[description]" is missing from JSON.');
        assert(json[r'description'] != null, 'Required key "SimilarEntry[description]" has a null value in JSON.');
        return true;
      }());

      return SimilarEntry(
        transactionId: mapValueOfType<String>(json, r'transactionId')!,
        date: mapValueOfType<String>(json, r'date')!,
        description: mapValueOfType<String>(json, r'description')!,
      );
    }
    return null;
  }

  static List<SimilarEntry> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SimilarEntry>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SimilarEntry.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SimilarEntry> mapFromJson(dynamic json) {
    final map = <String, SimilarEntry>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SimilarEntry.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SimilarEntry-objects as value to a dart map
  static Map<String, List<SimilarEntry>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SimilarEntry>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SimilarEntry.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'transactionId',
    'date',
    'description',
  };
}
