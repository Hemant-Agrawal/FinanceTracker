//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HistoryItem {
  /// Returns a new [HistoryItem] instance.
  HistoryItem({
    required this.id,
    required this.at,
    required this.via,
    required this.who,
    required this.action,
    required this.spaceName,
    required this.name,
    required this.count,
    this.changes = const [],
  });

  int id;

  /// A moment, as an ISO date and time in UTC.
  String at;

  ChangedVia via;

  /// Empty for what the server did by itself.
  String? who;

  /// Such as `bill.update`.
  String action;

  String? spaceName;

  /// What it was called then. Empty for what has no name.
  String? name;

  /// How many at once, for an import.
  int? count;

  List<Change> changes;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HistoryItem &&
          other.id == id &&
          other.at == at &&
          other.via == via &&
          other.who == who &&
          other.action == action &&
          other.spaceName == spaceName &&
          other.name == name &&
          other.count == count &&
          _deepEquality.equals(other.changes, changes);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (at.hashCode) +
      (via.hashCode) +
      (who == null ? 0 : who!.hashCode) +
      (action.hashCode) +
      (spaceName == null ? 0 : spaceName!.hashCode) +
      (name == null ? 0 : name!.hashCode) +
      (count == null ? 0 : count!.hashCode) +
      (changes.hashCode);

  @override
  String toString() =>
      'HistoryItem[id=$id, at=$at, via=$via, who=$who, action=$action, spaceName=$spaceName, name=$name, count=$count, changes=$changes]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'at'] = this.at;

    json[r'via'] = this.via;
    if (this.who != null) {
      json[r'who'] = this.who;
    } else {
      json[r'who'] = null;
    }

    json[r'action'] = this.action;
    if (this.spaceName != null) {
      json[r'spaceName'] = this.spaceName;
    } else {
      json[r'spaceName'] = null;
    }
    if (this.name != null) {
      json[r'name'] = this.name;
    } else {
      json[r'name'] = null;
    }
    if (this.count != null) {
      json[r'count'] = this.count;
    } else {
      json[r'count'] = null;
    }

    json[r'changes'] = this.changes;
    return json;
  }

  /// Returns a new [HistoryItem] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HistoryItem? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "HistoryItem[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "HistoryItem[id]" has a null value in JSON.');
        assert(json.containsKey(r'at'), 'Required key "HistoryItem[at]" is missing from JSON.');
        assert(json[r'at'] != null, 'Required key "HistoryItem[at]" has a null value in JSON.');
        assert(json.containsKey(r'via'), 'Required key "HistoryItem[via]" is missing from JSON.');
        assert(json[r'via'] != null, 'Required key "HistoryItem[via]" has a null value in JSON.');
        assert(json.containsKey(r'who'), 'Required key "HistoryItem[who]" is missing from JSON.');
        assert(json.containsKey(r'action'), 'Required key "HistoryItem[action]" is missing from JSON.');
        assert(json[r'action'] != null, 'Required key "HistoryItem[action]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "HistoryItem[spaceName]" is missing from JSON.');
        assert(json.containsKey(r'name'), 'Required key "HistoryItem[name]" is missing from JSON.');
        assert(json.containsKey(r'count'), 'Required key "HistoryItem[count]" is missing from JSON.');
        assert(json.containsKey(r'changes'), 'Required key "HistoryItem[changes]" is missing from JSON.');
        assert(json[r'changes'] != null, 'Required key "HistoryItem[changes]" has a null value in JSON.');
        return true;
      }());

      return HistoryItem(
        id: mapValueOfType<int>(json, r'id')!,
        at: mapValueOfType<String>(json, r'at')!,
        via: ChangedVia.fromJson(json[r'via'])!,
        who: mapValueOfType<String>(json, r'who'),
        action: mapValueOfType<String>(json, r'action')!,
        spaceName: mapValueOfType<String>(json, r'spaceName'),
        name: mapValueOfType<String>(json, r'name'),
        count: mapValueOfType<int>(json, r'count'),
        changes: Change.listFromJson(json[r'changes']),
      );
    }
    return null;
  }

  static List<HistoryItem> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HistoryItem>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HistoryItem.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HistoryItem> mapFromJson(dynamic json) {
    final map = <String, HistoryItem>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HistoryItem.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HistoryItem-objects as value to a dart map
  static Map<String, List<HistoryItem>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HistoryItem>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HistoryItem.listFromJson(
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
    'at',
    'via',
    'who',
    'action',
    'spaceName',
    'name',
    'count',
    'changes',
  };
}
