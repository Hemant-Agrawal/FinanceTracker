//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class FriendEntryPage {
  /// Returns a new [FriendEntryPage] instance.
  FriendEntryPage({
    this.rows = const [],
    required this.total,
    required this.page,
    required this.pageCount,
  });

  List<FriendEntry> rows;

  int total;

  int page;

  int pageCount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is FriendEntryPage &&
          _deepEquality.equals(other.rows, rows) &&
          other.total == total &&
          other.page == page &&
          other.pageCount == pageCount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (rows.hashCode) + (total.hashCode) + (page.hashCode) + (pageCount.hashCode);

  @override
  String toString() => 'FriendEntryPage[rows=$rows, total=$total, page=$page, pageCount=$pageCount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'rows'] = this.rows;

    json[r'total'] = this.total;

    json[r'page'] = this.page;

    json[r'pageCount'] = this.pageCount;
    return json;
  }

  /// Returns a new [FriendEntryPage] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static FriendEntryPage? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'rows'), 'Required key "FriendEntryPage[rows]" is missing from JSON.');
        assert(json[r'rows'] != null, 'Required key "FriendEntryPage[rows]" has a null value in JSON.');
        assert(json.containsKey(r'total'), 'Required key "FriendEntryPage[total]" is missing from JSON.');
        assert(json[r'total'] != null, 'Required key "FriendEntryPage[total]" has a null value in JSON.');
        assert(json.containsKey(r'page'), 'Required key "FriendEntryPage[page]" is missing from JSON.');
        assert(json[r'page'] != null, 'Required key "FriendEntryPage[page]" has a null value in JSON.');
        assert(json.containsKey(r'pageCount'), 'Required key "FriendEntryPage[pageCount]" is missing from JSON.');
        assert(json[r'pageCount'] != null, 'Required key "FriendEntryPage[pageCount]" has a null value in JSON.');
        return true;
      }());

      return FriendEntryPage(
        rows: FriendEntry.listFromJson(json[r'rows']),
        total: mapValueOfType<int>(json, r'total')!,
        page: mapValueOfType<int>(json, r'page')!,
        pageCount: mapValueOfType<int>(json, r'pageCount')!,
      );
    }
    return null;
  }

  static List<FriendEntryPage> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <FriendEntryPage>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = FriendEntryPage.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, FriendEntryPage> mapFromJson(dynamic json) {
    final map = <String, FriendEntryPage>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = FriendEntryPage.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of FriendEntryPage-objects as value to a dart map
  static Map<String, List<FriendEntryPage>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<FriendEntryPage>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = FriendEntryPage.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'rows',
    'total',
    'page',
    'pageCount',
  };
}
