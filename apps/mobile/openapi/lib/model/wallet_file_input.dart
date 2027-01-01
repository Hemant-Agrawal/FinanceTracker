//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class WalletFileInput {
  /// Returns a new [WalletFileInput] instance.
  WalletFileInput({
    required this.spaceId,
    required this.text,
  });

  String spaceId;

  String text;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is WalletFileInput && other.spaceId == spaceId && other.text == text;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spaceId.hashCode) + (text.hashCode);

  @override
  String toString() => 'WalletFileInput[spaceId=$spaceId, text=$text]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spaceId'] = this.spaceId;

    json[r'text'] = this.text;
    return json;
  }

  /// Returns a new [WalletFileInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static WalletFileInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spaceId'), 'Required key "WalletFileInput[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "WalletFileInput[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'text'), 'Required key "WalletFileInput[text]" is missing from JSON.');
        assert(json[r'text'] != null, 'Required key "WalletFileInput[text]" has a null value in JSON.');
        return true;
      }());

      return WalletFileInput(
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        text: mapValueOfType<String>(json, r'text')!,
      );
    }
    return null;
  }

  static List<WalletFileInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <WalletFileInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = WalletFileInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, WalletFileInput> mapFromJson(dynamic json) {
    final map = <String, WalletFileInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = WalletFileInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of WalletFileInput-objects as value to a dart map
  static Map<String, List<WalletFileInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<WalletFileInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = WalletFileInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'spaceId',
    'text',
  };
}
