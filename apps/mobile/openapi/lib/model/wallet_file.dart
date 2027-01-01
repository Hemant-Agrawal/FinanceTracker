//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class WalletFile {
  /// Returns a new [WalletFile] instance.
  WalletFile({
    required this.from,
    required this.to,
    required this.rows,
    required this.leftOut,
    required this.transfers,
    required this.labelled,
    this.accounts = const [],
    this.categories = const [],
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String from;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String to;

  int rows;

  /// Rows without a usable date or amount.
  int leftOut;

  /// Money moved between two accounts of the file.
  int transfers;

  /// Rows with labels, which are not brought over.
  int labelled;

  List<WalletAccount> accounts;

  List<WalletCategory> categories;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is WalletFile &&
          other.from == from &&
          other.to == to &&
          other.rows == rows &&
          other.leftOut == leftOut &&
          other.transfers == transfers &&
          other.labelled == labelled &&
          _deepEquality.equals(other.accounts, accounts) &&
          _deepEquality.equals(other.categories, categories);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (from.hashCode) +
      (to.hashCode) +
      (rows.hashCode) +
      (leftOut.hashCode) +
      (transfers.hashCode) +
      (labelled.hashCode) +
      (accounts.hashCode) +
      (categories.hashCode);

  @override
  String toString() =>
      'WalletFile[from=$from, to=$to, rows=$rows, leftOut=$leftOut, transfers=$transfers, labelled=$labelled, accounts=$accounts, categories=$categories]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'from'] = this.from;

    json[r'to'] = this.to;

    json[r'rows'] = this.rows;

    json[r'leftOut'] = this.leftOut;

    json[r'transfers'] = this.transfers;

    json[r'labelled'] = this.labelled;

    json[r'accounts'] = this.accounts;

    json[r'categories'] = this.categories;
    return json;
  }

  /// Returns a new [WalletFile] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static WalletFile? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'from'), 'Required key "WalletFile[from]" is missing from JSON.');
        assert(json[r'from'] != null, 'Required key "WalletFile[from]" has a null value in JSON.');
        assert(json.containsKey(r'to'), 'Required key "WalletFile[to]" is missing from JSON.');
        assert(json[r'to'] != null, 'Required key "WalletFile[to]" has a null value in JSON.');
        assert(json.containsKey(r'rows'), 'Required key "WalletFile[rows]" is missing from JSON.');
        assert(json[r'rows'] != null, 'Required key "WalletFile[rows]" has a null value in JSON.');
        assert(json.containsKey(r'leftOut'), 'Required key "WalletFile[leftOut]" is missing from JSON.');
        assert(json[r'leftOut'] != null, 'Required key "WalletFile[leftOut]" has a null value in JSON.');
        assert(json.containsKey(r'transfers'), 'Required key "WalletFile[transfers]" is missing from JSON.');
        assert(json[r'transfers'] != null, 'Required key "WalletFile[transfers]" has a null value in JSON.');
        assert(json.containsKey(r'labelled'), 'Required key "WalletFile[labelled]" is missing from JSON.');
        assert(json[r'labelled'] != null, 'Required key "WalletFile[labelled]" has a null value in JSON.');
        assert(json.containsKey(r'accounts'), 'Required key "WalletFile[accounts]" is missing from JSON.');
        assert(json[r'accounts'] != null, 'Required key "WalletFile[accounts]" has a null value in JSON.');
        assert(json.containsKey(r'categories'), 'Required key "WalletFile[categories]" is missing from JSON.');
        assert(json[r'categories'] != null, 'Required key "WalletFile[categories]" has a null value in JSON.');
        return true;
      }());

      return WalletFile(
        from: mapValueOfType<String>(json, r'from')!,
        to: mapValueOfType<String>(json, r'to')!,
        rows: mapValueOfType<int>(json, r'rows')!,
        leftOut: mapValueOfType<int>(json, r'leftOut')!,
        transfers: mapValueOfType<int>(json, r'transfers')!,
        labelled: mapValueOfType<int>(json, r'labelled')!,
        accounts: WalletAccount.listFromJson(json[r'accounts']),
        categories: WalletCategory.listFromJson(json[r'categories']),
      );
    }
    return null;
  }

  static List<WalletFile> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <WalletFile>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = WalletFile.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, WalletFile> mapFromJson(dynamic json) {
    final map = <String, WalletFile>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = WalletFile.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of WalletFile-objects as value to a dart map
  static Map<String, List<WalletFile>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<WalletFile>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = WalletFile.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'from',
    'to',
    'rows',
    'leftOut',
    'transfers',
    'labelled',
    'accounts',
    'categories',
  };
}
