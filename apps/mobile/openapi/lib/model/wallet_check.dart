//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class WalletCheck {
  /// Returns a new [WalletCheck] instance.
  WalletCheck({
    required this.added,
    required this.imported,
    this.similar = const [],
    this.accounts = const [],
    this.newCategories = const [],
  });

  int added;

  /// Came in with an earlier file.
  int imported;

  /// Look like a transaction that is there, so they are left out unless they are chosen.
  List<SimilarRecord> similar;

  /// How many of the added ones go into each account of the file. Moved money counts in both.
  List<WalletAdded> accounts;

  /// Categories that would be made.
  List<String> newCategories;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is WalletCheck &&
          other.added == added &&
          other.imported == imported &&
          _deepEquality.equals(other.similar, similar) &&
          _deepEquality.equals(other.accounts, accounts) &&
          _deepEquality.equals(other.newCategories, newCategories);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (added.hashCode) + (imported.hashCode) + (similar.hashCode) + (accounts.hashCode) + (newCategories.hashCode);

  @override
  String toString() =>
      'WalletCheck[added=$added, imported=$imported, similar=$similar, accounts=$accounts, newCategories=$newCategories]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'added'] = this.added;

    json[r'imported'] = this.imported;

    json[r'similar'] = this.similar;

    if (this.accounts.isNotEmpty) json[r'accounts'] = this.accounts;

    if (this.newCategories.isNotEmpty) json[r'newCategories'] = this.newCategories;
    return json;
  }

  /// Returns a new [WalletCheck] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static WalletCheck? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'added'), 'Required key "WalletCheck[added]" is missing from JSON.');
        assert(json[r'added'] != null, 'Required key "WalletCheck[added]" has a null value in JSON.');
        assert(json.containsKey(r'imported'), 'Required key "WalletCheck[imported]" is missing from JSON.');
        assert(json[r'imported'] != null, 'Required key "WalletCheck[imported]" has a null value in JSON.');
        assert(json.containsKey(r'similar'), 'Required key "WalletCheck[similar]" is missing from JSON.');
        assert(json[r'similar'] != null, 'Required key "WalletCheck[similar]" has a null value in JSON.');
        return true;
      }());

      return WalletCheck(
        added: mapValueOfType<int>(json, r'added')!,
        imported: mapValueOfType<int>(json, r'imported')!,
        similar: SimilarRecord.listFromJson(json[r'similar']),
        accounts: WalletAdded.listFromJson(json[r'accounts']),
        newCategories: json[r'newCategories'] is Iterable
            ? (json[r'newCategories'] as Iterable).cast<String>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<WalletCheck> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <WalletCheck>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = WalletCheck.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, WalletCheck> mapFromJson(dynamic json) {
    final map = <String, WalletCheck>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = WalletCheck.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of WalletCheck-objects as value to a dart map
  static Map<String, List<WalletCheck>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<WalletCheck>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = WalletCheck.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'added',
    'imported',
    'similar',
  };
}
