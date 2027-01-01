//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PictureInput {
  /// Returns a new [PictureInput] instance.
  PictureInput({
    required this.picture,
  });

  String picture;

  @override
  bool operator ==(Object other) => identical(this, other) || other is PictureInput && other.picture == picture;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (picture.hashCode);

  @override
  String toString() => 'PictureInput[picture=$picture]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'picture'] = this.picture;
    return json;
  }

  /// Returns a new [PictureInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PictureInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'picture'), 'Required key "PictureInput[picture]" is missing from JSON.');
        assert(json[r'picture'] != null, 'Required key "PictureInput[picture]" has a null value in JSON.');
        return true;
      }());

      return PictureInput(
        picture: mapValueOfType<String>(json, r'picture')!,
      );
    }
    return null;
  }

  static List<PictureInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PictureInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PictureInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PictureInput> mapFromJson(dynamic json) {
    final map = <String, PictureInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PictureInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PictureInput-objects as value to a dart map
  static Map<String, List<PictureInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PictureInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PictureInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'picture',
  };
}
