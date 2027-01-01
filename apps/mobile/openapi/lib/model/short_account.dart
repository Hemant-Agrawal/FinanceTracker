//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ShortAccount {
  /// Returns a new [ShortAccount] instance.
  ShortAccount({
    required this.accountId,
    required this.name,
    required this.date,
    required this.by,
    required this.because,
  });

  String accountId;

  String name;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  /// Whole paise, so 12550 is ₹125.50.
  int by;

  String? because;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ShortAccount &&
          other.accountId == accountId &&
          other.name == name &&
          other.date == date &&
          other.by == by &&
          other.because == because;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId.hashCode) +
      (name.hashCode) +
      (date.hashCode) +
      (by.hashCode) +
      (because == null ? 0 : because!.hashCode);

  @override
  String toString() => 'ShortAccount[accountId=$accountId, name=$name, date=$date, by=$by, because=$because]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'accountId'] = this.accountId;

    json[r'name'] = this.name;

    json[r'date'] = this.date;

    json[r'by'] = this.by;
    if (this.because != null) {
      json[r'because'] = this.because;
    } else {
      json[r'because'] = null;
    }
    return json;
  }

  /// Returns a new [ShortAccount] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ShortAccount? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'accountId'), 'Required key "ShortAccount[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "ShortAccount[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "ShortAccount[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "ShortAccount[name]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "ShortAccount[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "ShortAccount[date]" has a null value in JSON.');
        assert(json.containsKey(r'by'), 'Required key "ShortAccount[by]" is missing from JSON.');
        assert(json[r'by'] != null, 'Required key "ShortAccount[by]" has a null value in JSON.');
        assert(json.containsKey(r'because'), 'Required key "ShortAccount[because]" is missing from JSON.');
        return true;
      }());

      return ShortAccount(
        accountId: mapValueOfType<String>(json, r'accountId')!,
        name: mapValueOfType<String>(json, r'name')!,
        date: mapValueOfType<String>(json, r'date')!,
        by: mapValueOfType<int>(json, r'by')!,
        because: mapValueOfType<String>(json, r'because'),
      );
    }
    return null;
  }

  static List<ShortAccount> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ShortAccount>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ShortAccount.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ShortAccount> mapFromJson(dynamic json) {
    final map = <String, ShortAccount>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ShortAccount.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ShortAccount-objects as value to a dart map
  static Map<String, List<ShortAccount>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ShortAccount>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ShortAccount.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'accountId',
    'name',
    'date',
    'by',
    'because',
  };
}
