//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HomeProof {
  /// Returns a new [HomeProof] instance.
  HomeProof({
    required this.origin,
    required this.proof,
  });

  /// Send this as `Origin` with every change, also when the request goes to another address.
  String origin;

  /// HMAC-SHA256 of the nonce, a line break and `origin`, made with the key, as base64url.
  String proof;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is HomeProof && other.origin == origin && other.proof == proof;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (origin.hashCode) + (proof.hashCode);

  @override
  String toString() => 'HomeProof[origin=$origin, proof=$proof]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'origin'] = this.origin;

    json[r'proof'] = this.proof;
    return json;
  }

  /// Returns a new [HomeProof] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HomeProof? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'origin'), 'Required key "HomeProof[origin]" is missing from JSON.');
        assert(json[r'origin'] != null, 'Required key "HomeProof[origin]" has a null value in JSON.');
        assert(json.containsKey(r'proof'), 'Required key "HomeProof[proof]" is missing from JSON.');
        assert(json[r'proof'] != null, 'Required key "HomeProof[proof]" has a null value in JSON.');
        return true;
      }());

      return HomeProof(
        origin: mapValueOfType<String>(json, r'origin')!,
        proof: mapValueOfType<String>(json, r'proof')!,
      );
    }
    return null;
  }

  static List<HomeProof> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HomeProof>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HomeProof.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HomeProof> mapFromJson(dynamic json) {
    final map = <String, HomeProof>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HomeProof.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HomeProof-objects as value to a dart map
  static Map<String, List<HomeProof>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HomeProof>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HomeProof.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'origin',
    'proof',
  };
}
