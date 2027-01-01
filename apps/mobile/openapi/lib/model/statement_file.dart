//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class StatementFile {
  /// Returns a new [StatementFile] instance.
  StatementFile({
    required this.id,
    required this.name,
    required this.type,
    required this.size,
    required this.isLocked,
    required this.createdAt,
    this.accounts = const [],
    required this.from,
    required this.to,
  });

  String id;

  String name;

  String type;

  /// In bytes.
  int size;

  /// Needs the password of the bank to be opened.
  bool isLocked;

  /// A moment, as an ISO date and time in UTC.
  String createdAt;

  List<StatementAccount> accounts;

  /// First day of what was imported from it.
  String? from;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String? to;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is StatementFile &&
          other.id == id &&
          other.name == name &&
          other.type == type &&
          other.size == size &&
          other.isLocked == isLocked &&
          other.createdAt == createdAt &&
          _deepEquality.equals(other.accounts, accounts) &&
          other.from == from &&
          other.to == to;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (name.hashCode) +
      (type.hashCode) +
      (size.hashCode) +
      (isLocked.hashCode) +
      (createdAt.hashCode) +
      (accounts.hashCode) +
      (from == null ? 0 : from!.hashCode) +
      (to == null ? 0 : to!.hashCode);

  @override
  String toString() =>
      'StatementFile[id=$id, name=$name, type=$type, size=$size, isLocked=$isLocked, createdAt=$createdAt, accounts=$accounts, from=$from, to=$to]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'name'] = this.name;

    json[r'type'] = this.type;

    json[r'size'] = this.size;

    json[r'isLocked'] = this.isLocked;

    json[r'createdAt'] = this.createdAt;

    json[r'accounts'] = this.accounts;
    if (this.from != null) {
      json[r'from'] = this.from;
    } else {
      json[r'from'] = null;
    }
    if (this.to != null) {
      json[r'to'] = this.to;
    } else {
      json[r'to'] = null;
    }
    return json;
  }

  /// Returns a new [StatementFile] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static StatementFile? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "StatementFile[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "StatementFile[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "StatementFile[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "StatementFile[name]" has a null value in JSON.');
        assert(json.containsKey(r'type'), 'Required key "StatementFile[type]" is missing from JSON.');
        assert(json[r'type'] != null, 'Required key "StatementFile[type]" has a null value in JSON.');
        assert(json.containsKey(r'size'), 'Required key "StatementFile[size]" is missing from JSON.');
        assert(json[r'size'] != null, 'Required key "StatementFile[size]" has a null value in JSON.');
        assert(json.containsKey(r'isLocked'), 'Required key "StatementFile[isLocked]" is missing from JSON.');
        assert(json[r'isLocked'] != null, 'Required key "StatementFile[isLocked]" has a null value in JSON.');
        assert(json.containsKey(r'createdAt'), 'Required key "StatementFile[createdAt]" is missing from JSON.');
        assert(json[r'createdAt'] != null, 'Required key "StatementFile[createdAt]" has a null value in JSON.');
        assert(json.containsKey(r'accounts'), 'Required key "StatementFile[accounts]" is missing from JSON.');
        assert(json[r'accounts'] != null, 'Required key "StatementFile[accounts]" has a null value in JSON.');
        assert(json.containsKey(r'from'), 'Required key "StatementFile[from]" is missing from JSON.');
        assert(json.containsKey(r'to'), 'Required key "StatementFile[to]" is missing from JSON.');
        return true;
      }());

      return StatementFile(
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        type: mapValueOfType<String>(json, r'type')!,
        size: mapValueOfType<int>(json, r'size')!,
        isLocked: mapValueOfType<bool>(json, r'isLocked')!,
        createdAt: mapValueOfType<String>(json, r'createdAt')!,
        accounts: StatementAccount.listFromJson(json[r'accounts']),
        from: mapValueOfType<String>(json, r'from'),
        to: mapValueOfType<String>(json, r'to'),
      );
    }
    return null;
  }

  static List<StatementFile> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <StatementFile>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = StatementFile.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, StatementFile> mapFromJson(dynamic json) {
    final map = <String, StatementFile>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = StatementFile.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of StatementFile-objects as value to a dart map
  static Map<String, List<StatementFile>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<StatementFile>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = StatementFile.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'name',
    'type',
    'size',
    'isLocked',
    'createdAt',
    'accounts',
    'from',
    'to',
  };
}
