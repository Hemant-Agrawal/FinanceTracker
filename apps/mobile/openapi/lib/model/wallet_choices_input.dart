//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class WalletChoicesInput {
  /// Returns a new [WalletChoicesInput] instance.
  WalletChoicesInput({
    required this.spaceId,
    required this.text,
    this.accounts = const [],
    this.categories = const [],
  });

  String spaceId;

  String text;

  List<WalletAccountInput> accounts;

  List<WalletCategoryInput> categories;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is WalletChoicesInput &&
          other.spaceId == spaceId &&
          other.text == text &&
          _deepEquality.equals(other.accounts, accounts) &&
          _deepEquality.equals(other.categories, categories);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spaceId.hashCode) + (text.hashCode) + (accounts.hashCode) + (categories.hashCode);

  @override
  String toString() => 'WalletChoicesInput[spaceId=$spaceId, text=$text, accounts=$accounts, categories=$categories]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spaceId'] = this.spaceId;

    json[r'text'] = this.text;

    json[r'accounts'] = this.accounts;

    json[r'categories'] = this.categories;
    return json;
  }

  /// Returns a new [WalletChoicesInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static WalletChoicesInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spaceId'), 'Required key "WalletChoicesInput[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "WalletChoicesInput[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'text'), 'Required key "WalletChoicesInput[text]" is missing from JSON.');
        assert(json[r'text'] != null, 'Required key "WalletChoicesInput[text]" has a null value in JSON.');
        assert(json.containsKey(r'accounts'), 'Required key "WalletChoicesInput[accounts]" is missing from JSON.');
        assert(json[r'accounts'] != null, 'Required key "WalletChoicesInput[accounts]" has a null value in JSON.');
        assert(json.containsKey(r'categories'), 'Required key "WalletChoicesInput[categories]" is missing from JSON.');
        assert(json[r'categories'] != null, 'Required key "WalletChoicesInput[categories]" has a null value in JSON.');
        return true;
      }());

      return WalletChoicesInput(
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        text: mapValueOfType<String>(json, r'text')!,
        accounts: WalletAccountInput.listFromJson(json[r'accounts']),
        categories: WalletCategoryInput.listFromJson(json[r'categories']),
      );
    }
    return null;
  }

  static List<WalletChoicesInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <WalletChoicesInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = WalletChoicesInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, WalletChoicesInput> mapFromJson(dynamic json) {
    final map = <String, WalletChoicesInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = WalletChoicesInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of WalletChoicesInput-objects as value to a dart map
  static Map<String, List<WalletChoicesInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<WalletChoicesInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = WalletChoicesInput.listFromJson(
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
    'accounts',
    'categories',
  };
}
