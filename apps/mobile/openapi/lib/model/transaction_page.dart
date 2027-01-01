//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TransactionPage {
  /// Returns a new [TransactionPage] instance.
  TransactionPage({
    this.rows = const [],
    required this.total,
    required this.page,
    required this.pageCount,
  });

  List<Transaction> rows;

  /// Transactions on all pages together.
  int total;

  /// Counted from 1.
  int page;

  int pageCount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TransactionPage &&
          _deepEquality.equals(other.rows, rows) &&
          other.total == total &&
          other.page == page &&
          other.pageCount == pageCount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (rows.hashCode) + (total.hashCode) + (page.hashCode) + (pageCount.hashCode);

  @override
  String toString() => 'TransactionPage[rows=$rows, total=$total, page=$page, pageCount=$pageCount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'rows'] = this.rows;

    json[r'total'] = this.total;

    json[r'page'] = this.page;

    json[r'pageCount'] = this.pageCount;
    return json;
  }

  /// Returns a new [TransactionPage] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TransactionPage? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'rows'), 'Required key "TransactionPage[rows]" is missing from JSON.');
        assert(json[r'rows'] != null, 'Required key "TransactionPage[rows]" has a null value in JSON.');
        assert(json.containsKey(r'total'), 'Required key "TransactionPage[total]" is missing from JSON.');
        assert(json[r'total'] != null, 'Required key "TransactionPage[total]" has a null value in JSON.');
        assert(json.containsKey(r'page'), 'Required key "TransactionPage[page]" is missing from JSON.');
        assert(json[r'page'] != null, 'Required key "TransactionPage[page]" has a null value in JSON.');
        assert(json.containsKey(r'pageCount'), 'Required key "TransactionPage[pageCount]" is missing from JSON.');
        assert(json[r'pageCount'] != null, 'Required key "TransactionPage[pageCount]" has a null value in JSON.');
        return true;
      }());

      return TransactionPage(
        rows: Transaction.listFromJson(json[r'rows']),
        total: mapValueOfType<int>(json, r'total')!,
        page: mapValueOfType<int>(json, r'page')!,
        pageCount: mapValueOfType<int>(json, r'pageCount')!,
      );
    }
    return null;
  }

  static List<TransactionPage> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TransactionPage>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TransactionPage.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TransactionPage> mapFromJson(dynamic json) {
    final map = <String, TransactionPage>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TransactionPage.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TransactionPage-objects as value to a dart map
  static Map<String, List<TransactionPage>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TransactionPage>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TransactionPage.listFromJson(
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
