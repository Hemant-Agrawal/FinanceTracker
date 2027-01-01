//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class WalletInput {
  /// Returns a new [WalletInput] instance.
  WalletInput({
    required this.spaceId,
    required this.text,
    this.accounts = const [],
    this.categories = const [],
    required this.fileName,
    this.addAnyway = const [],
  });

  String spaceId;

  String text;

  List<WalletAccountInput> accounts;

  List<WalletCategoryInput> categories;

  String fileName;

  List<int> addAnyway;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is WalletInput &&
          other.spaceId == spaceId &&
          other.text == text &&
          _deepEquality.equals(other.accounts, accounts) &&
          _deepEquality.equals(other.categories, categories) &&
          other.fileName == fileName &&
          _deepEquality.equals(other.addAnyway, addAnyway);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spaceId.hashCode) +
      (text.hashCode) +
      (accounts.hashCode) +
      (categories.hashCode) +
      (fileName.hashCode) +
      (addAnyway.hashCode);

  @override
  String toString() =>
      'WalletInput[spaceId=$spaceId, text=$text, accounts=$accounts, categories=$categories, fileName=$fileName, addAnyway=$addAnyway]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spaceId'] = this.spaceId;

    json[r'text'] = this.text;

    json[r'accounts'] = this.accounts;

    json[r'categories'] = this.categories;

    json[r'fileName'] = this.fileName;

    json[r'addAnyway'] = this.addAnyway;
    return json;
  }

  /// Returns a new [WalletInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static WalletInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spaceId'), 'Required key "WalletInput[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "WalletInput[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'text'), 'Required key "WalletInput[text]" is missing from JSON.');
        assert(json[r'text'] != null, 'Required key "WalletInput[text]" has a null value in JSON.');
        assert(json.containsKey(r'accounts'), 'Required key "WalletInput[accounts]" is missing from JSON.');
        assert(json[r'accounts'] != null, 'Required key "WalletInput[accounts]" has a null value in JSON.');
        assert(json.containsKey(r'categories'), 'Required key "WalletInput[categories]" is missing from JSON.');
        assert(json[r'categories'] != null, 'Required key "WalletInput[categories]" has a null value in JSON.');
        assert(json.containsKey(r'fileName'), 'Required key "WalletInput[fileName]" is missing from JSON.');
        assert(json[r'fileName'] != null, 'Required key "WalletInput[fileName]" has a null value in JSON.');
        assert(json.containsKey(r'addAnyway'), 'Required key "WalletInput[addAnyway]" is missing from JSON.');
        assert(json[r'addAnyway'] != null, 'Required key "WalletInput[addAnyway]" has a null value in JSON.');
        return true;
      }());

      return WalletInput(
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        text: mapValueOfType<String>(json, r'text')!,
        accounts: WalletAccountInput.listFromJson(json[r'accounts']),
        categories: WalletCategoryInput.listFromJson(json[r'categories']),
        fileName: mapValueOfType<String>(json, r'fileName')!,
        addAnyway: json[r'addAnyway'] is Iterable
            ? (json[r'addAnyway'] as Iterable).cast<int>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<WalletInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <WalletInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = WalletInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, WalletInput> mapFromJson(dynamic json) {
    final map = <String, WalletInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = WalletInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of WalletInput-objects as value to a dart map
  static Map<String, List<WalletInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<WalletInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = WalletInput.listFromJson(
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
    'fileName',
    'addAnyway',
  };
}
