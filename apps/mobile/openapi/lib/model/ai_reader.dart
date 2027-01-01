//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class AiReader {
  /// Returns a new [AiReader] instance.
  AiReader({
    required this.model,
    required this.host,
    required this.isLocal,
  });

  String model;

  /// The computer that gets the text or picture.
  String host;

  /// On the server itself or its own network, so nothing leaves it.
  bool isLocal;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AiReader && other.model == model && other.host == host && other.isLocal == isLocal;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (model.hashCode) + (host.hashCode) + (isLocal.hashCode);

  @override
  String toString() => 'AiReader[model=$model, host=$host, isLocal=$isLocal]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'model'] = this.model;

    json[r'host'] = this.host;

    json[r'isLocal'] = this.isLocal;
    return json;
  }

  /// Returns a new [AiReader] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static AiReader? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'model'), 'Required key "AiReader[model]" is missing from JSON.');
        assert(json[r'model'] != null, 'Required key "AiReader[model]" has a null value in JSON.');
        assert(json.containsKey(r'host'), 'Required key "AiReader[host]" is missing from JSON.');
        assert(json[r'host'] != null, 'Required key "AiReader[host]" has a null value in JSON.');
        assert(json.containsKey(r'isLocal'), 'Required key "AiReader[isLocal]" is missing from JSON.');
        assert(json[r'isLocal'] != null, 'Required key "AiReader[isLocal]" has a null value in JSON.');
        return true;
      }());

      return AiReader(
        model: mapValueOfType<String>(json, r'model')!,
        host: mapValueOfType<String>(json, r'host')!,
        isLocal: mapValueOfType<bool>(json, r'isLocal')!,
      );
    }
    return null;
  }

  static List<AiReader> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AiReader>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AiReader.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, AiReader> mapFromJson(dynamic json) {
    final map = <String, AiReader>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = AiReader.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of AiReader-objects as value to a dart map
  static Map<String, List<AiReader>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<AiReader>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = AiReader.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'model',
    'host',
    'isLocal',
  };
}
