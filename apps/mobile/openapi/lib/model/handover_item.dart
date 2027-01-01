//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandoverItem {
  /// Returns a new [HandoverItem] instance.
  HandoverItem({
    required this.noteId,
    required this.accountId,
    required this.name,
    required this.kind,
    required this.assetKind,
    required this.holder,
    required this.spaceName,
    required this.amount,
    required this.provider,
    required this.maturesOn,
    this.parts = const [],
    required this.fields,
    required this.nominee,
    required this.needsNominee,
    required this.bank,
  });

  String? noteId;

  /// Empty for something that is not in the app, such as a locker.
  String? accountId;

  String name;

  AccountKind? kind;

  AssetKind? assetKind;

  String? holder;

  /// Set for an account in a family space.
  String? spaceName;

  /// Below zero for what is owed. Empty when it is not shown.
  int? amount;

  String? provider;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String? maturesOn;

  /// Funds and stocks in it.
  List<HandoverPart> parts;

  HandoverFields fields;

  /// From the note, or else from the saved bank details.
  String? nominee;

  bool needsNominee;

  /// Only when it is read, and only what was saved.
  HandoverBank? bank;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HandoverItem &&
          other.noteId == noteId &&
          other.accountId == accountId &&
          other.name == name &&
          other.kind == kind &&
          other.assetKind == assetKind &&
          other.holder == holder &&
          other.spaceName == spaceName &&
          other.amount == amount &&
          other.provider == provider &&
          other.maturesOn == maturesOn &&
          _deepEquality.equals(other.parts, parts) &&
          other.fields == fields &&
          other.nominee == nominee &&
          other.needsNominee == needsNominee &&
          other.bank == bank;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (noteId == null ? 0 : noteId!.hashCode) +
      (accountId == null ? 0 : accountId!.hashCode) +
      (name.hashCode) +
      (kind == null ? 0 : kind!.hashCode) +
      (assetKind == null ? 0 : assetKind!.hashCode) +
      (holder == null ? 0 : holder!.hashCode) +
      (spaceName == null ? 0 : spaceName!.hashCode) +
      (amount == null ? 0 : amount!.hashCode) +
      (provider == null ? 0 : provider!.hashCode) +
      (maturesOn == null ? 0 : maturesOn!.hashCode) +
      (parts.hashCode) +
      (fields.hashCode) +
      (nominee == null ? 0 : nominee!.hashCode) +
      (needsNominee.hashCode) +
      (bank == null ? 0 : bank!.hashCode);

  @override
  String toString() =>
      'HandoverItem[noteId=$noteId, accountId=$accountId, name=$name, kind=$kind, assetKind=$assetKind, holder=$holder, spaceName=$spaceName, amount=$amount, provider=$provider, maturesOn=$maturesOn, parts=$parts, fields=$fields, nominee=$nominee, needsNominee=$needsNominee, bank=$bank]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.noteId != null) {
      json[r'noteId'] = this.noteId;
    } else {
      json[r'noteId'] = null;
    }
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    } else {
      json[r'accountId'] = null;
    }

    json[r'name'] = this.name;
    if (this.kind != null) {
      json[r'kind'] = this.kind;
    } else {
      json[r'kind'] = null;
    }
    if (this.assetKind != null) {
      json[r'assetKind'] = this.assetKind;
    } else {
      json[r'assetKind'] = null;
    }
    if (this.holder != null) {
      json[r'holder'] = this.holder;
    } else {
      json[r'holder'] = null;
    }
    if (this.spaceName != null) {
      json[r'spaceName'] = this.spaceName;
    } else {
      json[r'spaceName'] = null;
    }
    if (this.amount != null) {
      json[r'amount'] = this.amount;
    } else {
      json[r'amount'] = null;
    }
    if (this.provider != null) {
      json[r'provider'] = this.provider;
    } else {
      json[r'provider'] = null;
    }
    if (this.maturesOn != null) {
      json[r'maturesOn'] = this.maturesOn;
    } else {
      json[r'maturesOn'] = null;
    }

    json[r'parts'] = this.parts;

    json[r'fields'] = this.fields;
    if (this.nominee != null) {
      json[r'nominee'] = this.nominee;
    } else {
      json[r'nominee'] = null;
    }

    json[r'needsNominee'] = this.needsNominee;
    if (this.bank != null) {
      json[r'bank'] = this.bank;
    } else {
      json[r'bank'] = null;
    }
    return json;
  }

  /// Returns a new [HandoverItem] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandoverItem? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'noteId'), 'Required key "HandoverItem[noteId]" is missing from JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "HandoverItem[accountId]" is missing from JSON.');
        assert(json.containsKey(r'name'), 'Required key "HandoverItem[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "HandoverItem[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "HandoverItem[kind]" is missing from JSON.');
        assert(json.containsKey(r'assetKind'), 'Required key "HandoverItem[assetKind]" is missing from JSON.');
        assert(json.containsKey(r'holder'), 'Required key "HandoverItem[holder]" is missing from JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "HandoverItem[spaceName]" is missing from JSON.');
        assert(json.containsKey(r'amount'), 'Required key "HandoverItem[amount]" is missing from JSON.');
        assert(json.containsKey(r'provider'), 'Required key "HandoverItem[provider]" is missing from JSON.');
        assert(json.containsKey(r'maturesOn'), 'Required key "HandoverItem[maturesOn]" is missing from JSON.');
        assert(json.containsKey(r'parts'), 'Required key "HandoverItem[parts]" is missing from JSON.');
        assert(json[r'parts'] != null, 'Required key "HandoverItem[parts]" has a null value in JSON.');
        assert(json.containsKey(r'fields'), 'Required key "HandoverItem[fields]" is missing from JSON.');
        assert(json[r'fields'] != null, 'Required key "HandoverItem[fields]" has a null value in JSON.');
        assert(json.containsKey(r'nominee'), 'Required key "HandoverItem[nominee]" is missing from JSON.');
        assert(json.containsKey(r'needsNominee'), 'Required key "HandoverItem[needsNominee]" is missing from JSON.');
        assert(json[r'needsNominee'] != null, 'Required key "HandoverItem[needsNominee]" has a null value in JSON.');
        assert(json.containsKey(r'bank'), 'Required key "HandoverItem[bank]" is missing from JSON.');
        return true;
      }());

      return HandoverItem(
        noteId: mapValueOfType<String>(json, r'noteId'),
        accountId: mapValueOfType<String>(json, r'accountId'),
        name: mapValueOfType<String>(json, r'name')!,
        kind: AccountKind.fromJson(json[r'kind']),
        assetKind: AssetKind.fromJson(json[r'assetKind']),
        holder: mapValueOfType<String>(json, r'holder'),
        spaceName: mapValueOfType<String>(json, r'spaceName'),
        amount: mapValueOfType<int>(json, r'amount'),
        provider: mapValueOfType<String>(json, r'provider'),
        maturesOn: mapValueOfType<String>(json, r'maturesOn'),
        parts: HandoverPart.listFromJson(json[r'parts']),
        fields: HandoverFields.fromJson(json[r'fields'])!,
        nominee: mapValueOfType<String>(json, r'nominee'),
        needsNominee: mapValueOfType<bool>(json, r'needsNominee')!,
        bank: HandoverBank.fromJson(json[r'bank']),
      );
    }
    return null;
  }

  static List<HandoverItem> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandoverItem>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandoverItem.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandoverItem> mapFromJson(dynamic json) {
    final map = <String, HandoverItem>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandoverItem.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandoverItem-objects as value to a dart map
  static Map<String, List<HandoverItem>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandoverItem>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandoverItem.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'noteId',
    'accountId',
    'name',
    'kind',
    'assetKind',
    'holder',
    'spaceName',
    'amount',
    'provider',
    'maturesOn',
    'parts',
    'fields',
    'nominee',
    'needsNominee',
    'bank',
  };
}
