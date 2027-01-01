//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ImportBatch {
  /// Returns a new [ImportBatch] instance.
  ImportBatch({
    required this.id,
    required this.account,
    required this.fileName,
    required this.createdAt,
    required this.by,
    required this.added,
    required this.canUndo,
    required this.fileId,
  });

  String id;

  /// Empty when the file held several accounts.
  String? account;

  String fileName;

  /// A moment, as an ISO date and time in UTC.
  String createdAt;

  String by;

  int added;

  bool canUndo;

  /// The original, for whoever sent it.
  String? fileId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ImportBatch &&
          other.id == id &&
          other.account == account &&
          other.fileName == fileName &&
          other.createdAt == createdAt &&
          other.by == by &&
          other.added == added &&
          other.canUndo == canUndo &&
          other.fileId == fileId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (account == null ? 0 : account!.hashCode) +
      (fileName.hashCode) +
      (createdAt.hashCode) +
      (by.hashCode) +
      (added.hashCode) +
      (canUndo.hashCode) +
      (fileId == null ? 0 : fileId!.hashCode);

  @override
  String toString() =>
      'ImportBatch[id=$id, account=$account, fileName=$fileName, createdAt=$createdAt, by=$by, added=$added, canUndo=$canUndo, fileId=$fileId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;
    if (this.account != null) {
      json[r'account'] = this.account;
    } else {
      json[r'account'] = null;
    }

    json[r'fileName'] = this.fileName;

    json[r'createdAt'] = this.createdAt;

    json[r'by'] = this.by;

    json[r'added'] = this.added;

    json[r'canUndo'] = this.canUndo;
    if (this.fileId != null) {
      json[r'fileId'] = this.fileId;
    } else {
      json[r'fileId'] = null;
    }
    return json;
  }

  /// Returns a new [ImportBatch] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ImportBatch? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "ImportBatch[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "ImportBatch[id]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "ImportBatch[account]" is missing from JSON.');
        assert(json.containsKey(r'fileName'), 'Required key "ImportBatch[fileName]" is missing from JSON.');
        assert(json[r'fileName'] != null, 'Required key "ImportBatch[fileName]" has a null value in JSON.');
        assert(json.containsKey(r'createdAt'), 'Required key "ImportBatch[createdAt]" is missing from JSON.');
        assert(json[r'createdAt'] != null, 'Required key "ImportBatch[createdAt]" has a null value in JSON.');
        assert(json.containsKey(r'by'), 'Required key "ImportBatch[by]" is missing from JSON.');
        assert(json[r'by'] != null, 'Required key "ImportBatch[by]" has a null value in JSON.');
        assert(json.containsKey(r'added'), 'Required key "ImportBatch[added]" is missing from JSON.');
        assert(json[r'added'] != null, 'Required key "ImportBatch[added]" has a null value in JSON.');
        assert(json.containsKey(r'canUndo'), 'Required key "ImportBatch[canUndo]" is missing from JSON.');
        assert(json[r'canUndo'] != null, 'Required key "ImportBatch[canUndo]" has a null value in JSON.');
        assert(json.containsKey(r'fileId'), 'Required key "ImportBatch[fileId]" is missing from JSON.');
        return true;
      }());

      return ImportBatch(
        id: mapValueOfType<String>(json, r'id')!,
        account: mapValueOfType<String>(json, r'account'),
        fileName: mapValueOfType<String>(json, r'fileName')!,
        createdAt: mapValueOfType<String>(json, r'createdAt')!,
        by: mapValueOfType<String>(json, r'by')!,
        added: mapValueOfType<int>(json, r'added')!,
        canUndo: mapValueOfType<bool>(json, r'canUndo')!,
        fileId: mapValueOfType<String>(json, r'fileId'),
      );
    }
    return null;
  }

  static List<ImportBatch> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ImportBatch>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ImportBatch.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ImportBatch> mapFromJson(dynamic json) {
    final map = <String, ImportBatch>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ImportBatch.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ImportBatch-objects as value to a dart map
  static Map<String, List<ImportBatch>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ImportBatch>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ImportBatch.listFromJson(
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
    'fileName',
    'createdAt',
    'by',
    'added',
    'canUndo',
    'fileId',
  };
}
