//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class WalletCategory {
  /// Returns a new [WalletCategory] instance.
  WalletCategory({
    required this.key,
    required this.name,
    required this.kind,
    required this.rows,
    required this.suggestion,
    required this.isMoved,
  });

  /// Names it in the import.
  String key;

  String name;

  CategoryKind kind;

  int rows;

  /// A category of this space that fits.
  String? suggestion;

  /// Moved money whose other side is not in the file.
  bool isMoved;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is WalletCategory &&
          other.key == key &&
          other.name == name &&
          other.kind == kind &&
          other.rows == rows &&
          other.suggestion == suggestion &&
          other.isMoved == isMoved;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (key.hashCode) +
      (name.hashCode) +
      (kind.hashCode) +
      (rows.hashCode) +
      (suggestion == null ? 0 : suggestion!.hashCode) +
      (isMoved.hashCode);

  @override
  String toString() =>
      'WalletCategory[key=$key, name=$name, kind=$kind, rows=$rows, suggestion=$suggestion, isMoved=$isMoved]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'key'] = this.key;

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;

    json[r'rows'] = this.rows;
    if (this.suggestion != null) {
      json[r'suggestion'] = this.suggestion;
    } else {
      json[r'suggestion'] = null;
    }

    json[r'isMoved'] = this.isMoved;
    return json;
  }

  /// Returns a new [WalletCategory] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static WalletCategory? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'key'), 'Required key "WalletCategory[key]" is missing from JSON.');
        assert(json[r'key'] != null, 'Required key "WalletCategory[key]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "WalletCategory[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "WalletCategory[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "WalletCategory[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "WalletCategory[kind]" has a null value in JSON.');
        assert(json.containsKey(r'rows'), 'Required key "WalletCategory[rows]" is missing from JSON.');
        assert(json[r'rows'] != null, 'Required key "WalletCategory[rows]" has a null value in JSON.');
        assert(json.containsKey(r'suggestion'), 'Required key "WalletCategory[suggestion]" is missing from JSON.');
        assert(json.containsKey(r'isMoved'), 'Required key "WalletCategory[isMoved]" is missing from JSON.');
        assert(json[r'isMoved'] != null, 'Required key "WalletCategory[isMoved]" has a null value in JSON.');
        return true;
      }());

      return WalletCategory(
        key: mapValueOfType<String>(json, r'key')!,
        name: mapValueOfType<String>(json, r'name')!,
        kind: CategoryKind.fromJson(json[r'kind'])!,
        rows: mapValueOfType<int>(json, r'rows')!,
        suggestion: mapValueOfType<String>(json, r'suggestion'),
        isMoved: mapValueOfType<bool>(json, r'isMoved')!,
      );
    }
    return null;
  }

  static List<WalletCategory> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <WalletCategory>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = WalletCategory.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, WalletCategory> mapFromJson(dynamic json) {
    final map = <String, WalletCategory>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = WalletCategory.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of WalletCategory-objects as value to a dart map
  static Map<String, List<WalletCategory>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<WalletCategory>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = WalletCategory.listFromJson(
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
    'name',
    'kind',
    'rows',
    'suggestion',
    'isMoved',
  };
}
