//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class DematStatement {
  /// Returns a new [DematStatement] instance.
  DematStatement({
    required this.date,
    this.demats = const [],
    required this.folios,
    this.unread = const [],
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  List<DematAccount> demats;

  DematFolios folios;

  /// Names of securities that could not be read.
  List<String> unread;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DematStatement &&
          other.date == date &&
          _deepEquality.equals(other.demats, demats) &&
          other.folios == folios &&
          _deepEquality.equals(other.unread, unread);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) + (demats.hashCode) + (folios.hashCode) + (unread.hashCode);

  @override
  String toString() => 'DematStatement[date=$date, demats=$demats, folios=$folios, unread=$unread]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'demats'] = this.demats;

    json[r'folios'] = this.folios;

    json[r'unread'] = this.unread;
    return json;
  }

  /// Returns a new [DematStatement] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static DematStatement? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "DematStatement[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "DematStatement[date]" has a null value in JSON.');
        assert(json.containsKey(r'demats'), 'Required key "DematStatement[demats]" is missing from JSON.');
        assert(json[r'demats'] != null, 'Required key "DematStatement[demats]" has a null value in JSON.');
        assert(json.containsKey(r'folios'), 'Required key "DematStatement[folios]" is missing from JSON.');
        assert(json[r'folios'] != null, 'Required key "DematStatement[folios]" has a null value in JSON.');
        assert(json.containsKey(r'unread'), 'Required key "DematStatement[unread]" is missing from JSON.');
        assert(json[r'unread'] != null, 'Required key "DematStatement[unread]" has a null value in JSON.');
        return true;
      }());

      return DematStatement(
        date: mapValueOfType<String>(json, r'date')!,
        demats: DematAccount.listFromJson(json[r'demats']),
        folios: DematFolios.fromJson(json[r'folios'])!,
        unread: json[r'unread'] is Iterable
            ? (json[r'unread'] as Iterable).cast<String>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<DematStatement> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DematStatement>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DematStatement.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, DematStatement> mapFromJson(dynamic json) {
    final map = <String, DematStatement>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = DematStatement.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of DematStatement-objects as value to a dart map
  static Map<String, List<DematStatement>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<DematStatement>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = DematStatement.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'date',
    'demats',
    'folios',
    'unread',
  };
}
