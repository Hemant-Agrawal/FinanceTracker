//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class NetWorthItem {
  /// Returns a new [NetWorthItem] instance.
  NetWorthItem({
    required this.accountId,
    required this.groupId,
    required this.name,
    required this.holder,
    required this.spaceName,
    required this.kind,
    required this.holds,
    required this.value,
  });

  String accountId;

  /// For what is open with a splitting group, which is no account.
  String? groupId;

  String name;

  String? holder;

  String spaceName;

  AccountKind kind;

  AccountHolds? holds;

  /// Whole paise. Always above zero, also for what is owed.
  int value;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is NetWorthItem &&
          other.accountId == accountId &&
          other.groupId == groupId &&
          other.name == name &&
          other.holder == holder &&
          other.spaceName == spaceName &&
          other.kind == kind &&
          other.holds == holds &&
          other.value == value;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId.hashCode) +
      (groupId == null ? 0 : groupId!.hashCode) +
      (name.hashCode) +
      (holder == null ? 0 : holder!.hashCode) +
      (spaceName.hashCode) +
      (kind.hashCode) +
      (holds == null ? 0 : holds!.hashCode) +
      (value.hashCode);

  @override
  String toString() =>
      'NetWorthItem[accountId=$accountId, groupId=$groupId, name=$name, holder=$holder, spaceName=$spaceName, kind=$kind, holds=$holds, value=$value]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'accountId'] = this.accountId;
    if (this.groupId != null) {
      json[r'groupId'] = this.groupId;
    } else {
      json[r'groupId'] = null;
    }

    json[r'name'] = this.name;
    if (this.holder != null) {
      json[r'holder'] = this.holder;
    } else {
      json[r'holder'] = null;
    }

    json[r'spaceName'] = this.spaceName;

    json[r'kind'] = this.kind;
    if (this.holds != null) {
      json[r'holds'] = this.holds;
    } else {
      json[r'holds'] = null;
    }

    json[r'value'] = this.value;
    return json;
  }

  /// Returns a new [NetWorthItem] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static NetWorthItem? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'accountId'), 'Required key "NetWorthItem[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "NetWorthItem[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'groupId'), 'Required key "NetWorthItem[groupId]" is missing from JSON.');
        assert(json.containsKey(r'name'), 'Required key "NetWorthItem[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "NetWorthItem[name]" has a null value in JSON.');
        assert(json.containsKey(r'holder'), 'Required key "NetWorthItem[holder]" is missing from JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "NetWorthItem[spaceName]" is missing from JSON.');
        assert(json[r'spaceName'] != null, 'Required key "NetWorthItem[spaceName]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "NetWorthItem[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "NetWorthItem[kind]" has a null value in JSON.');
        assert(json.containsKey(r'holds'), 'Required key "NetWorthItem[holds]" is missing from JSON.');
        assert(json.containsKey(r'value'), 'Required key "NetWorthItem[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "NetWorthItem[value]" has a null value in JSON.');
        return true;
      }());

      return NetWorthItem(
        accountId: mapValueOfType<String>(json, r'accountId')!,
        groupId: mapValueOfType<String>(json, r'groupId'),
        name: mapValueOfType<String>(json, r'name')!,
        holder: mapValueOfType<String>(json, r'holder'),
        spaceName: mapValueOfType<String>(json, r'spaceName')!,
        kind: AccountKind.fromJson(json[r'kind'])!,
        holds: AccountHolds.fromJson(json[r'holds']),
        value: mapValueOfType<int>(json, r'value')!,
      );
    }
    return null;
  }

  static List<NetWorthItem> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NetWorthItem>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NetWorthItem.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, NetWorthItem> mapFromJson(dynamic json) {
    final map = <String, NetWorthItem>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = NetWorthItem.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of NetWorthItem-objects as value to a dart map
  static Map<String, List<NetWorthItem>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<NetWorthItem>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = NetWorthItem.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'accountId',
    'groupId',
    'name',
    'holder',
    'spaceName',
    'kind',
    'holds',
    'value',
  };
}
