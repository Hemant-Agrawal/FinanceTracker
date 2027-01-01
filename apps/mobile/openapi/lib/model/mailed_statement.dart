//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class MailedStatement {
  /// Returns a new [MailedStatement] instance.
  MailedStatement({
    required this.id,
    required this.sender,
    required this.receivedAt,
    required this.status,
    this.doubts = const [],
  });

  String id;

  /// The domain it came from.
  String sender;

  /// A moment, as an ISO date and time in UTC.
  String receivedAt;

  /// found: not opened yet. held: opened, and waits for a yes.
  MailedStatus status;

  List<StatementDoubt> doubts;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MailedStatement &&
          other.id == id &&
          other.sender == sender &&
          other.receivedAt == receivedAt &&
          other.status == status &&
          _deepEquality.equals(other.doubts, doubts);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (sender.hashCode) + (receivedAt.hashCode) + (status.hashCode) + (doubts.hashCode);

  @override
  String toString() =>
      'MailedStatement[id=$id, sender=$sender, receivedAt=$receivedAt, status=$status, doubts=$doubts]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'sender'] = this.sender;

    json[r'receivedAt'] = this.receivedAt;

    json[r'status'] = this.status;

    json[r'doubts'] = this.doubts;
    return json;
  }

  /// Returns a new [MailedStatement] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static MailedStatement? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "MailedStatement[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "MailedStatement[id]" has a null value in JSON.');
        assert(json.containsKey(r'sender'), 'Required key "MailedStatement[sender]" is missing from JSON.');
        assert(json[r'sender'] != null, 'Required key "MailedStatement[sender]" has a null value in JSON.');
        assert(json.containsKey(r'receivedAt'), 'Required key "MailedStatement[receivedAt]" is missing from JSON.');
        assert(json[r'receivedAt'] != null, 'Required key "MailedStatement[receivedAt]" has a null value in JSON.');
        assert(json.containsKey(r'status'), 'Required key "MailedStatement[status]" is missing from JSON.');
        assert(json[r'status'] != null, 'Required key "MailedStatement[status]" has a null value in JSON.');
        assert(json.containsKey(r'doubts'), 'Required key "MailedStatement[doubts]" is missing from JSON.');
        assert(json[r'doubts'] != null, 'Required key "MailedStatement[doubts]" has a null value in JSON.');
        return true;
      }());

      return MailedStatement(
        id: mapValueOfType<String>(json, r'id')!,
        sender: mapValueOfType<String>(json, r'sender')!,
        receivedAt: mapValueOfType<String>(json, r'receivedAt')!,
        status: MailedStatus.fromJson(json[r'status'])!,
        doubts: StatementDoubt.listFromJson(json[r'doubts']),
      );
    }
    return null;
  }

  static List<MailedStatement> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <MailedStatement>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = MailedStatement.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, MailedStatement> mapFromJson(dynamic json) {
    final map = <String, MailedStatement>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = MailedStatement.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of MailedStatement-objects as value to a dart map
  static Map<String, List<MailedStatement>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<MailedStatement>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = MailedStatement.listFromJson(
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
    'sender',
    'receivedAt',
    'status',
    'doubts',
  };
}
