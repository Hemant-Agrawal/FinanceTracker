//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Readers {
  /// Returns a new [Readers] instance.
  Readers({
    required this.reader,
    required this.canScan,
  });

  /// The AI model an admin set up.
  AiReader? reader;

  /// The server finds the text in pictures by itself.
  bool canScan;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is Readers && other.reader == reader && other.canScan == canScan;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (reader == null ? 0 : reader!.hashCode) + (canScan.hashCode);

  @override
  String toString() => 'Readers[reader=$reader, canScan=$canScan]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.reader != null) {
      json[r'reader'] = this.reader;
    } else {
      json[r'reader'] = null;
    }

    json[r'canScan'] = this.canScan;
    return json;
  }

  /// Returns a new [Readers] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Readers? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'reader'), 'Required key "Readers[reader]" is missing from JSON.');
        assert(json.containsKey(r'canScan'), 'Required key "Readers[canScan]" is missing from JSON.');
        assert(json[r'canScan'] != null, 'Required key "Readers[canScan]" has a null value in JSON.');
        return true;
      }());

      return Readers(
        reader: AiReader.fromJson(json[r'reader']),
        canScan: mapValueOfType<bool>(json, r'canScan')!,
      );
    }
    return null;
  }

  static List<Readers> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Readers>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Readers.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Readers> mapFromJson(dynamic json) {
    final map = <String, Readers>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Readers.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Readers-objects as value to a dart map
  static Map<String, List<Readers>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Readers>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Readers.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'reader',
    'canScan',
  };
}
