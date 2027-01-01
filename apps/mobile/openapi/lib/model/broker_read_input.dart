//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class BrokerReadInput {
  /// Returns a new [BrokerReadInput] instance.
  BrokerReadInput({
    this.pass,
  });

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? pass;

  @override
  bool operator ==(Object other) => identical(this, other) || other is BrokerReadInput && other.pass == pass;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (pass == null ? 0 : pass!.hashCode);

  @override
  String toString() => 'BrokerReadInput[pass=$pass]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.pass != null) {
      json[r'pass'] = this.pass;
    }
    return json;
  }

  /// Returns a new [BrokerReadInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static BrokerReadInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        return true;
      }());

      return BrokerReadInput(
        pass: mapValueOfType<String>(json, r'pass'),
      );
    }
    return null;
  }

  static List<BrokerReadInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <BrokerReadInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = BrokerReadInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, BrokerReadInput> mapFromJson(dynamic json) {
    final map = <String, BrokerReadInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = BrokerReadInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of BrokerReadInput-objects as value to a dart map
  static Map<String, List<BrokerReadInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<BrokerReadInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = BrokerReadInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{};
}
