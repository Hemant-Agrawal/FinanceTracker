//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class WalletAccountInput {
  /// Returns a new [WalletAccountInput] instance.
  WalletAccountInput({
    required this.key,
    required this.to,
  });

  String key;

  WalletTargetInput? to;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is WalletAccountInput && other.key == key && other.to == to;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (key.hashCode) + (to == null ? 0 : to!.hashCode);

  @override
  String toString() => 'WalletAccountInput[key=$key, to=$to]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'key'] = this.key;
    if (this.to != null) {
      json[r'to'] = this.to;
    } else {
      json[r'to'] = null;
    }
    return json;
  }

  /// Returns a new [WalletAccountInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static WalletAccountInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'key'), 'Required key "WalletAccountInput[key]" is missing from JSON.');
        assert(json[r'key'] != null, 'Required key "WalletAccountInput[key]" has a null value in JSON.');
        assert(json.containsKey(r'to'), 'Required key "WalletAccountInput[to]" is missing from JSON.');
        return true;
      }());

      return WalletAccountInput(
        key: mapValueOfType<String>(json, r'key')!,
        to: WalletTargetInput.fromJson(json[r'to']),
      );
    }
    return null;
  }

  static List<WalletAccountInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <WalletAccountInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = WalletAccountInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, WalletAccountInput> mapFromJson(dynamic json) {
    final map = <String, WalletAccountInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = WalletAccountInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of WalletAccountInput-objects as value to a dart map
  static Map<String, List<WalletAccountInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<WalletAccountInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = WalletAccountInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'key',
    'to',
  };
}
