//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class AiRequest {
  /// Returns a new [AiRequest] instance.
  AiRequest({
    required this.id,
    required this.title,
    this.changes = const [],
    required this.note,
    required this.reason,
    required this.connection,
    required this.requestedBy,
    required this.spaceName,
    required this.status,
    required this.createdAt,
    required this.canDecide,
    required this.canUndo,
  });

  String id;

  String title;

  List<AiChange> changes;

  /// Why it waits instead of being done directly.
  String? note;

  /// What the assistant says about it. Nobody checked that.
  String? reason;

  String connection;

  String requestedBy;

  String spaceName;

  AiRequestStatus status;

  /// A moment, as an ISO date and time in UTC.
  String createdAt;

  bool canDecide;

  bool canUndo;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AiRequest &&
          other.id == id &&
          other.title == title &&
          _deepEquality.equals(other.changes, changes) &&
          other.note == note &&
          other.reason == reason &&
          other.connection == connection &&
          other.requestedBy == requestedBy &&
          other.spaceName == spaceName &&
          other.status == status &&
          other.createdAt == createdAt &&
          other.canDecide == canDecide &&
          other.canUndo == canUndo;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (title.hashCode) +
      (changes.hashCode) +
      (note == null ? 0 : note!.hashCode) +
      (reason == null ? 0 : reason!.hashCode) +
      (connection.hashCode) +
      (requestedBy.hashCode) +
      (spaceName.hashCode) +
      (status.hashCode) +
      (createdAt.hashCode) +
      (canDecide.hashCode) +
      (canUndo.hashCode);

  @override
  String toString() =>
      'AiRequest[id=$id, title=$title, changes=$changes, note=$note, reason=$reason, connection=$connection, requestedBy=$requestedBy, spaceName=$spaceName, status=$status, createdAt=$createdAt, canDecide=$canDecide, canUndo=$canUndo]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'title'] = this.title;

    json[r'changes'] = this.changes;
    if (this.note != null) {
      json[r'note'] = this.note;
    } else {
      json[r'note'] = null;
    }
    if (this.reason != null) {
      json[r'reason'] = this.reason;
    } else {
      json[r'reason'] = null;
    }

    json[r'connection'] = this.connection;

    json[r'requestedBy'] = this.requestedBy;

    json[r'spaceName'] = this.spaceName;

    json[r'status'] = this.status;

    json[r'createdAt'] = this.createdAt;

    json[r'canDecide'] = this.canDecide;

    json[r'canUndo'] = this.canUndo;
    return json;
  }

  /// Returns a new [AiRequest] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static AiRequest? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "AiRequest[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "AiRequest[id]" has a null value in JSON.');
        assert(json.containsKey(r'title'), 'Required key "AiRequest[title]" is missing from JSON.');
        assert(json[r'title'] != null, 'Required key "AiRequest[title]" has a null value in JSON.');
        assert(json.containsKey(r'changes'), 'Required key "AiRequest[changes]" is missing from JSON.');
        assert(json[r'changes'] != null, 'Required key "AiRequest[changes]" has a null value in JSON.');
        assert(json.containsKey(r'note'), 'Required key "AiRequest[note]" is missing from JSON.');
        assert(json.containsKey(r'reason'), 'Required key "AiRequest[reason]" is missing from JSON.');
        assert(json.containsKey(r'connection'), 'Required key "AiRequest[connection]" is missing from JSON.');
        assert(json[r'connection'] != null, 'Required key "AiRequest[connection]" has a null value in JSON.');
        assert(json.containsKey(r'requestedBy'), 'Required key "AiRequest[requestedBy]" is missing from JSON.');
        assert(json[r'requestedBy'] != null, 'Required key "AiRequest[requestedBy]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "AiRequest[spaceName]" is missing from JSON.');
        assert(json[r'spaceName'] != null, 'Required key "AiRequest[spaceName]" has a null value in JSON.');
        assert(json.containsKey(r'status'), 'Required key "AiRequest[status]" is missing from JSON.');
        assert(json[r'status'] != null, 'Required key "AiRequest[status]" has a null value in JSON.');
        assert(json.containsKey(r'createdAt'), 'Required key "AiRequest[createdAt]" is missing from JSON.');
        assert(json[r'createdAt'] != null, 'Required key "AiRequest[createdAt]" has a null value in JSON.');
        assert(json.containsKey(r'canDecide'), 'Required key "AiRequest[canDecide]" is missing from JSON.');
        assert(json[r'canDecide'] != null, 'Required key "AiRequest[canDecide]" has a null value in JSON.');
        assert(json.containsKey(r'canUndo'), 'Required key "AiRequest[canUndo]" is missing from JSON.');
        assert(json[r'canUndo'] != null, 'Required key "AiRequest[canUndo]" has a null value in JSON.');
        return true;
      }());

      return AiRequest(
        id: mapValueOfType<String>(json, r'id')!,
        title: mapValueOfType<String>(json, r'title')!,
        changes: AiChange.listFromJson(json[r'changes']),
        note: mapValueOfType<String>(json, r'note'),
        reason: mapValueOfType<String>(json, r'reason'),
        connection: mapValueOfType<String>(json, r'connection')!,
        requestedBy: mapValueOfType<String>(json, r'requestedBy')!,
        spaceName: mapValueOfType<String>(json, r'spaceName')!,
        status: AiRequestStatus.fromJson(json[r'status'])!,
        createdAt: mapValueOfType<String>(json, r'createdAt')!,
        canDecide: mapValueOfType<bool>(json, r'canDecide')!,
        canUndo: mapValueOfType<bool>(json, r'canUndo')!,
      );
    }
    return null;
  }

  static List<AiRequest> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AiRequest>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AiRequest.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, AiRequest> mapFromJson(dynamic json) {
    final map = <String, AiRequest>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = AiRequest.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of AiRequest-objects as value to a dart map
  static Map<String, List<AiRequest>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<AiRequest>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = AiRequest.listFromJson(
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
    'title',
    'changes',
    'note',
    'reason',
    'connection',
    'requestedBy',
    'spaceName',
    'status',
    'createdAt',
    'canDecide',
    'canUndo',
  };
}
