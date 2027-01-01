//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class VaultSharesInput {
  /// Returns a new [VaultSharesInput] instance.
  VaultSharesInput({
    this.shares = const [],
  });

  List<VaultShareInput> shares;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is VaultSharesInput && _deepEquality.equals(other.shares, shares);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (shares.hashCode);

  @override
  String toString() => 'VaultSharesInput[shares=$shares]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'shares'] = this.shares;
    return json;
  }

  /// Returns a new [VaultSharesInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static VaultSharesInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'shares'), 'Required key "VaultSharesInput[shares]" is missing from JSON.');
        assert(json[r'shares'] != null, 'Required key "VaultSharesInput[shares]" has a null value in JSON.');
        return true;
      }());

      return VaultSharesInput(
        shares: VaultShareInput.listFromJson(json[r'shares']),
      );
    }
    return null;
  }

  static List<VaultSharesInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <VaultSharesInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = VaultSharesInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, VaultSharesInput> mapFromJson(dynamic json) {
    final map = <String, VaultSharesInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = VaultSharesInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of VaultSharesInput-objects as value to a dart map
  static Map<String, List<VaultSharesInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<VaultSharesInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = VaultSharesInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'shares',
  };
}
