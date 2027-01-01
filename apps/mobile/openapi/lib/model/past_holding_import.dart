//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PastHoldingImport {
  /// Returns a new [PastHoldingImport] instance.
  PastHoldingImport({
    required this.id,
    required this.account,
    required this.to,
    required this.createdAt,
    required this.canUndo,
    required this.fileId,
  });

  String id;

  String account;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String to;

  /// A moment, as an ISO date and time in UTC.
  String createdAt;

  bool canUndo;

  /// The original, for whoever sent it.
  String? fileId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PastHoldingImport &&
          other.id == id &&
          other.account == account &&
          other.to == to &&
          other.createdAt == createdAt &&
          other.canUndo == canUndo &&
          other.fileId == fileId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (account.hashCode) +
      (to.hashCode) +
      (createdAt.hashCode) +
      (canUndo.hashCode) +
      (fileId == null ? 0 : fileId!.hashCode);

  @override
  String toString() =>
      'PastHoldingImport[id=$id, account=$account, to=$to, createdAt=$createdAt, canUndo=$canUndo, fileId=$fileId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'account'] = this.account;

    json[r'to'] = this.to;

    json[r'createdAt'] = this.createdAt;

    json[r'canUndo'] = this.canUndo;
    if (this.fileId != null) {
      json[r'fileId'] = this.fileId;
    } else {
      json[r'fileId'] = null;
    }
    return json;
  }

  /// Returns a new [PastHoldingImport] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PastHoldingImport? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "PastHoldingImport[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "PastHoldingImport[id]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "PastHoldingImport[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "PastHoldingImport[account]" has a null value in JSON.');
        assert(json.containsKey(r'to'), 'Required key "PastHoldingImport[to]" is missing from JSON.');
        assert(json[r'to'] != null, 'Required key "PastHoldingImport[to]" has a null value in JSON.');
        assert(json.containsKey(r'createdAt'), 'Required key "PastHoldingImport[createdAt]" is missing from JSON.');
        assert(json[r'createdAt'] != null, 'Required key "PastHoldingImport[createdAt]" has a null value in JSON.');
        assert(json.containsKey(r'canUndo'), 'Required key "PastHoldingImport[canUndo]" is missing from JSON.');
        assert(json[r'canUndo'] != null, 'Required key "PastHoldingImport[canUndo]" has a null value in JSON.');
        assert(json.containsKey(r'fileId'), 'Required key "PastHoldingImport[fileId]" is missing from JSON.');
        return true;
      }());

      return PastHoldingImport(
        id: mapValueOfType<String>(json, r'id')!,
        account: mapValueOfType<String>(json, r'account')!,
        to: mapValueOfType<String>(json, r'to')!,
        createdAt: mapValueOfType<String>(json, r'createdAt')!,
        canUndo: mapValueOfType<bool>(json, r'canUndo')!,
        fileId: mapValueOfType<String>(json, r'fileId'),
      );
    }
    return null;
  }

  static List<PastHoldingImport> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PastHoldingImport>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PastHoldingImport.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PastHoldingImport> mapFromJson(dynamic json) {
    final map = <String, PastHoldingImport>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PastHoldingImport.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PastHoldingImport-objects as value to a dart map
  static Map<String, List<PastHoldingImport>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PastHoldingImport>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PastHoldingImport.listFromJson(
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
    'account',
    'to',
    'createdAt',
    'canUndo',
    'fileId',
  };
}
