//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SplitPerson {
  /// Returns a new [SplitPerson] instance.
  SplitPerson({
    required this.id,
    required this.name,
    required this.userId,
    required this.isMember,
    required this.invited,
    required this.balance,
  });

  String id;

  String name;

  /// Set once they have a login, also after they left.
  String? userId;

  /// False for a friend without a login, and for someone who left.
  bool isMember;

  /// Was asked to join, and has not answered yet.
  bool invited;

  /// Whole paise, so 12550 is ₹125.50.
  int balance;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SplitPerson &&
          other.id == id &&
          other.name == name &&
          other.userId == userId &&
          other.isMember == isMember &&
          other.invited == invited &&
          other.balance == balance;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (name.hashCode) +
      (userId == null ? 0 : userId!.hashCode) +
      (isMember.hashCode) +
      (invited.hashCode) +
      (balance.hashCode);

  @override
  String toString() =>
      'SplitPerson[id=$id, name=$name, userId=$userId, isMember=$isMember, invited=$invited, balance=$balance]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'name'] = this.name;
    if (this.userId != null) {
      json[r'userId'] = this.userId;
    } else {
      json[r'userId'] = null;
    }

    json[r'isMember'] = this.isMember;

    json[r'invited'] = this.invited;

    json[r'balance'] = this.balance;
    return json;
  }

  /// Returns a new [SplitPerson] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SplitPerson? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "SplitPerson[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "SplitPerson[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "SplitPerson[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "SplitPerson[name]" has a null value in JSON.');
        assert(json.containsKey(r'userId'), 'Required key "SplitPerson[userId]" is missing from JSON.');
        assert(json.containsKey(r'isMember'), 'Required key "SplitPerson[isMember]" is missing from JSON.');
        assert(json[r'isMember'] != null, 'Required key "SplitPerson[isMember]" has a null value in JSON.');
        assert(json.containsKey(r'invited'), 'Required key "SplitPerson[invited]" is missing from JSON.');
        assert(json[r'invited'] != null, 'Required key "SplitPerson[invited]" has a null value in JSON.');
        assert(json.containsKey(r'balance'), 'Required key "SplitPerson[balance]" is missing from JSON.');
        assert(json[r'balance'] != null, 'Required key "SplitPerson[balance]" has a null value in JSON.');
        return true;
      }());

      return SplitPerson(
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        userId: mapValueOfType<String>(json, r'userId'),
        isMember: mapValueOfType<bool>(json, r'isMember')!,
        invited: mapValueOfType<bool>(json, r'invited')!,
        balance: mapValueOfType<int>(json, r'balance')!,
      );
    }
    return null;
  }

  static List<SplitPerson> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SplitPerson>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SplitPerson.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SplitPerson> mapFromJson(dynamic json) {
    final map = <String, SplitPerson>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SplitPerson.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SplitPerson-objects as value to a dart map
  static Map<String, List<SplitPerson>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SplitPerson>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SplitPerson.listFromJson(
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
    'userId',
    'isMember',
    'invited',
    'balance',
  };
}
