//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SplitGroupDetail {
  /// Returns a new [SplitGroupDetail] instance.
  SplitGroupDetail({
    required this.id,
    required this.name,
    required this.kind,
    required this.role,
    required this.canEdit,
    required this.me,
    this.people = const [],
    this.debts = const [],
  });

  String id;

  String name;

  GroupKind kind;

  SpaceRole role;

  bool canEdit;

  /// The own entry in `people`.
  String? me;

  List<SplitPerson> people;

  /// The fewest payments that settle the group, between ids of `people`.
  List<Debt> debts;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SplitGroupDetail &&
          other.id == id &&
          other.name == name &&
          other.kind == kind &&
          other.role == role &&
          other.canEdit == canEdit &&
          other.me == me &&
          _deepEquality.equals(other.people, people) &&
          _deepEquality.equals(other.debts, debts);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (name.hashCode) +
      (kind.hashCode) +
      (role.hashCode) +
      (canEdit.hashCode) +
      (me == null ? 0 : me!.hashCode) +
      (people.hashCode) +
      (debts.hashCode);

  @override
  String toString() =>
      'SplitGroupDetail[id=$id, name=$name, kind=$kind, role=$role, canEdit=$canEdit, me=$me, people=$people, debts=$debts]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;

    json[r'role'] = this.role;

    json[r'canEdit'] = this.canEdit;
    if (this.me != null) {
      json[r'me'] = this.me;
    } else {
      json[r'me'] = null;
    }

    json[r'people'] = this.people;

    json[r'debts'] = this.debts;
    return json;
  }

  /// Returns a new [SplitGroupDetail] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SplitGroupDetail? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "SplitGroupDetail[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "SplitGroupDetail[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "SplitGroupDetail[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "SplitGroupDetail[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "SplitGroupDetail[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "SplitGroupDetail[kind]" has a null value in JSON.');
        assert(json.containsKey(r'role'), 'Required key "SplitGroupDetail[role]" is missing from JSON.');
        assert(json[r'role'] != null, 'Required key "SplitGroupDetail[role]" has a null value in JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "SplitGroupDetail[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "SplitGroupDetail[canEdit]" has a null value in JSON.');
        assert(json.containsKey(r'me'), 'Required key "SplitGroupDetail[me]" is missing from JSON.');
        assert(json.containsKey(r'people'), 'Required key "SplitGroupDetail[people]" is missing from JSON.');
        assert(json[r'people'] != null, 'Required key "SplitGroupDetail[people]" has a null value in JSON.');
        assert(json.containsKey(r'debts'), 'Required key "SplitGroupDetail[debts]" is missing from JSON.');
        assert(json[r'debts'] != null, 'Required key "SplitGroupDetail[debts]" has a null value in JSON.');
        return true;
      }());

      return SplitGroupDetail(
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        kind: GroupKind.fromJson(json[r'kind'])!,
        role: SpaceRole.fromJson(json[r'role'])!,
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
        me: mapValueOfType<String>(json, r'me'),
        people: SplitPerson.listFromJson(json[r'people']),
        debts: Debt.listFromJson(json[r'debts']),
      );
    }
    return null;
  }

  static List<SplitGroupDetail> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SplitGroupDetail>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SplitGroupDetail.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SplitGroupDetail> mapFromJson(dynamic json) {
    final map = <String, SplitGroupDetail>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SplitGroupDetail.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SplitGroupDetail-objects as value to a dart map
  static Map<String, List<SplitGroupDetail>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SplitGroupDetail>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SplitGroupDetail.listFromJson(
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
    'kind',
    'role',
    'canEdit',
    'me',
    'people',
    'debts',
  };
}
