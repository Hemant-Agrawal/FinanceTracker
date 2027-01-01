//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Account {
  /// Returns a new [Account] instance.
  Account({
    required this.id,
    required this.spaceId,
    required this.spaceName,
    required this.name,
    required this.kind,
    required this.holder,
    required this.balance,
    required this.foreign,
    required this.holds,
    required this.canEdit,
    required this.lockedUntil,
    this.endings = const [],
  });

  String id;

  String spaceId;

  String spaceName;

  String name;

  AccountKind kind;

  String? holder;

  /// Whole paise, so 12550 is ₹125.50.
  int balance;

  /// For an account in another currency. `balance` is worked out from it.
  ForeignBalance? foreign;

  /// What an investment account is used for. Empty for a plain balance.
  AccountHolds? holds;

  /// Whether you may add transactions to it.
  bool canEdit;

  /// Checked against the bank up to this day. Nothing before can change.
  String? lockedUntil;

  /// Last digits by which bank messages name it.
  List<String> endings;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Account &&
          other.id == id &&
          other.spaceId == spaceId &&
          other.spaceName == spaceName &&
          other.name == name &&
          other.kind == kind &&
          other.holder == holder &&
          other.balance == balance &&
          other.foreign == foreign &&
          other.holds == holds &&
          other.canEdit == canEdit &&
          other.lockedUntil == lockedUntil &&
          _deepEquality.equals(other.endings, endings);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (spaceId.hashCode) +
      (spaceName.hashCode) +
      (name.hashCode) +
      (kind.hashCode) +
      (holder == null ? 0 : holder!.hashCode) +
      (balance.hashCode) +
      (foreign == null ? 0 : foreign!.hashCode) +
      (holds == null ? 0 : holds!.hashCode) +
      (canEdit.hashCode) +
      (lockedUntil == null ? 0 : lockedUntil!.hashCode) +
      (endings.hashCode);

  @override
  String toString() =>
      'Account[id=$id, spaceId=$spaceId, spaceName=$spaceName, name=$name, kind=$kind, holder=$holder, balance=$balance, foreign=$foreign, holds=$holds, canEdit=$canEdit, lockedUntil=$lockedUntil, endings=$endings]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'spaceId'] = this.spaceId;

    json[r'spaceName'] = this.spaceName;

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;
    if (this.holder != null) {
      json[r'holder'] = this.holder;
    } else {
      json[r'holder'] = null;
    }

    json[r'balance'] = this.balance;
    if (this.foreign != null) {
      json[r'foreign'] = this.foreign;
    } else {
      json[r'foreign'] = null;
    }
    if (this.holds != null) {
      json[r'holds'] = this.holds;
    } else {
      json[r'holds'] = null;
    }

    json[r'canEdit'] = this.canEdit;
    if (this.lockedUntil != null) {
      json[r'lockedUntil'] = this.lockedUntil;
    } else {
      json[r'lockedUntil'] = null;
    }

    json[r'endings'] = this.endings;
    return json;
  }

  /// Returns a new [Account] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Account? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Account[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Account[id]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "Account[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "Account[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "Account[spaceName]" is missing from JSON.');
        assert(json[r'spaceName'] != null, 'Required key "Account[spaceName]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Account[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Account[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "Account[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "Account[kind]" has a null value in JSON.');
        assert(json.containsKey(r'holder'), 'Required key "Account[holder]" is missing from JSON.');
        assert(json.containsKey(r'balance'), 'Required key "Account[balance]" is missing from JSON.');
        assert(json[r'balance'] != null, 'Required key "Account[balance]" has a null value in JSON.');
        assert(json.containsKey(r'foreign'), 'Required key "Account[foreign]" is missing from JSON.');
        assert(json.containsKey(r'holds'), 'Required key "Account[holds]" is missing from JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "Account[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "Account[canEdit]" has a null value in JSON.');
        assert(json.containsKey(r'lockedUntil'), 'Required key "Account[lockedUntil]" is missing from JSON.');
        assert(json.containsKey(r'endings'), 'Required key "Account[endings]" is missing from JSON.');
        assert(json[r'endings'] != null, 'Required key "Account[endings]" has a null value in JSON.');
        return true;
      }());

      return Account(
        id: mapValueOfType<String>(json, r'id')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        spaceName: mapValueOfType<String>(json, r'spaceName')!,
        name: mapValueOfType<String>(json, r'name')!,
        kind: AccountKind.fromJson(json[r'kind'])!,
        holder: mapValueOfType<String>(json, r'holder'),
        balance: mapValueOfType<int>(json, r'balance')!,
        foreign: ForeignBalance.fromJson(json[r'foreign']),
        holds: AccountHolds.fromJson(json[r'holds']),
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
        lockedUntil: mapValueOfType<String>(json, r'lockedUntil'),
        endings: json[r'endings'] is Iterable
            ? (json[r'endings'] as Iterable).cast<String>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<Account> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Account>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Account.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Account> mapFromJson(dynamic json) {
    final map = <String, Account>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Account.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Account-objects as value to a dart map
  static Map<String, List<Account>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Account>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Account.listFromJson(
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
    'spaceId',
    'spaceName',
    'name',
    'kind',
    'holder',
    'balance',
    'foreign',
    'holds',
    'canEdit',
    'lockedUntil',
    'endings',
  };
}
