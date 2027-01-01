//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class VaultItem {
  /// Returns a new [VaultItem] instance.
  VaultItem({
    required this.id,
    required this.kind,
    required this.label,
    required this.cardType,
    required this.accountId,
    required this.isMine,
    required this.ownerName,
    required this.ending,
    required this.network,
    required this.ifsc,
    required this.branch,
    this.shares = const [],
    required this.problem,
  });

  String id;

  VaultKind kind;

  String label;

  CardType? cardType;

  String? accountId;

  bool isMine;

  String ownerName;

  /// The last four digits.
  String? ending;

  String? network;

  String? ifsc;

  String? branch;

  /// Only for what is your own.
  List<VaultShare> shares;

  /// Why it cannot be read, such as after the secret of the server changed.
  String? problem;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VaultItem &&
          other.id == id &&
          other.kind == kind &&
          other.label == label &&
          other.cardType == cardType &&
          other.accountId == accountId &&
          other.isMine == isMine &&
          other.ownerName == ownerName &&
          other.ending == ending &&
          other.network == network &&
          other.ifsc == ifsc &&
          other.branch == branch &&
          _deepEquality.equals(other.shares, shares) &&
          other.problem == problem;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (kind.hashCode) +
      (label.hashCode) +
      (cardType == null ? 0 : cardType!.hashCode) +
      (accountId == null ? 0 : accountId!.hashCode) +
      (isMine.hashCode) +
      (ownerName.hashCode) +
      (ending == null ? 0 : ending!.hashCode) +
      (network == null ? 0 : network!.hashCode) +
      (ifsc == null ? 0 : ifsc!.hashCode) +
      (branch == null ? 0 : branch!.hashCode) +
      (shares.hashCode) +
      (problem == null ? 0 : problem!.hashCode);

  @override
  String toString() =>
      'VaultItem[id=$id, kind=$kind, label=$label, cardType=$cardType, accountId=$accountId, isMine=$isMine, ownerName=$ownerName, ending=$ending, network=$network, ifsc=$ifsc, branch=$branch, shares=$shares, problem=$problem]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'kind'] = this.kind;

    json[r'label'] = this.label;
    if (this.cardType != null) {
      json[r'cardType'] = this.cardType;
    } else {
      json[r'cardType'] = null;
    }
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    } else {
      json[r'accountId'] = null;
    }

    json[r'isMine'] = this.isMine;

    json[r'ownerName'] = this.ownerName;
    if (this.ending != null) {
      json[r'ending'] = this.ending;
    } else {
      json[r'ending'] = null;
    }
    if (this.network != null) {
      json[r'network'] = this.network;
    } else {
      json[r'network'] = null;
    }
    if (this.ifsc != null) {
      json[r'ifsc'] = this.ifsc;
    } else {
      json[r'ifsc'] = null;
    }
    if (this.branch != null) {
      json[r'branch'] = this.branch;
    } else {
      json[r'branch'] = null;
    }

    json[r'shares'] = this.shares;
    if (this.problem != null) {
      json[r'problem'] = this.problem;
    } else {
      json[r'problem'] = null;
    }
    return json;
  }

  /// Returns a new [VaultItem] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static VaultItem? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "VaultItem[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "VaultItem[id]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "VaultItem[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "VaultItem[kind]" has a null value in JSON.');
        assert(json.containsKey(r'label'), 'Required key "VaultItem[label]" is missing from JSON.');
        assert(json[r'label'] != null, 'Required key "VaultItem[label]" has a null value in JSON.');
        assert(json.containsKey(r'cardType'), 'Required key "VaultItem[cardType]" is missing from JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "VaultItem[accountId]" is missing from JSON.');
        assert(json.containsKey(r'isMine'), 'Required key "VaultItem[isMine]" is missing from JSON.');
        assert(json[r'isMine'] != null, 'Required key "VaultItem[isMine]" has a null value in JSON.');
        assert(json.containsKey(r'ownerName'), 'Required key "VaultItem[ownerName]" is missing from JSON.');
        assert(json[r'ownerName'] != null, 'Required key "VaultItem[ownerName]" has a null value in JSON.');
        assert(json.containsKey(r'ending'), 'Required key "VaultItem[ending]" is missing from JSON.');
        assert(json.containsKey(r'network'), 'Required key "VaultItem[network]" is missing from JSON.');
        assert(json.containsKey(r'ifsc'), 'Required key "VaultItem[ifsc]" is missing from JSON.');
        assert(json.containsKey(r'branch'), 'Required key "VaultItem[branch]" is missing from JSON.');
        assert(json.containsKey(r'shares'), 'Required key "VaultItem[shares]" is missing from JSON.');
        assert(json[r'shares'] != null, 'Required key "VaultItem[shares]" has a null value in JSON.');
        assert(json.containsKey(r'problem'), 'Required key "VaultItem[problem]" is missing from JSON.');
        return true;
      }());

      return VaultItem(
        id: mapValueOfType<String>(json, r'id')!,
        kind: VaultKind.fromJson(json[r'kind'])!,
        label: mapValueOfType<String>(json, r'label')!,
        cardType: CardType.fromJson(json[r'cardType']),
        accountId: mapValueOfType<String>(json, r'accountId'),
        isMine: mapValueOfType<bool>(json, r'isMine')!,
        ownerName: mapValueOfType<String>(json, r'ownerName')!,
        ending: mapValueOfType<String>(json, r'ending'),
        network: mapValueOfType<String>(json, r'network'),
        ifsc: mapValueOfType<String>(json, r'ifsc'),
        branch: mapValueOfType<String>(json, r'branch'),
        shares: VaultShare.listFromJson(json[r'shares']),
        problem: mapValueOfType<String>(json, r'problem'),
      );
    }
    return null;
  }

  static List<VaultItem> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <VaultItem>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = VaultItem.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, VaultItem> mapFromJson(dynamic json) {
    final map = <String, VaultItem>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = VaultItem.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of VaultItem-objects as value to a dart map
  static Map<String, List<VaultItem>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<VaultItem>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = VaultItem.listFromJson(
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
    'kind',
    'label',
    'cardType',
    'accountId',
    'isMine',
    'ownerName',
    'ending',
    'network',
    'ifsc',
    'branch',
    'shares',
    'problem',
  };
}
