//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandoverBank {
  /// Returns a new [HandoverBank] instance.
  HandoverBank({
    this.accountNumber,
    this.ifsc,
    this.branch,
    this.customerId,
    this.phone,
  });

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? accountNumber;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? ifsc;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? branch;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? customerId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? phone;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HandoverBank &&
          other.accountNumber == accountNumber &&
          other.ifsc == ifsc &&
          other.branch == branch &&
          other.customerId == customerId &&
          other.phone == phone;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountNumber == null ? 0 : accountNumber!.hashCode) +
      (ifsc == null ? 0 : ifsc!.hashCode) +
      (branch == null ? 0 : branch!.hashCode) +
      (customerId == null ? 0 : customerId!.hashCode) +
      (phone == null ? 0 : phone!.hashCode);

  @override
  String toString() =>
      'HandoverBank[accountNumber=$accountNumber, ifsc=$ifsc, branch=$branch, customerId=$customerId, phone=$phone]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.accountNumber != null) {
      json[r'accountNumber'] = this.accountNumber;
    }
    if (this.ifsc != null) {
      json[r'ifsc'] = this.ifsc;
    }
    if (this.branch != null) {
      json[r'branch'] = this.branch;
    }
    if (this.customerId != null) {
      json[r'customerId'] = this.customerId;
    }
    if (this.phone != null) {
      json[r'phone'] = this.phone;
    }
    return json;
  }

  /// Returns a new [HandoverBank] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandoverBank? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        return true;
      }());

      return HandoverBank(
        accountNumber: mapValueOfType<String>(json, r'accountNumber'),
        ifsc: mapValueOfType<String>(json, r'ifsc'),
        branch: mapValueOfType<String>(json, r'branch'),
        customerId: mapValueOfType<String>(json, r'customerId'),
        phone: mapValueOfType<String>(json, r'phone'),
      );
    }
    return null;
  }

  static List<HandoverBank> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandoverBank>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandoverBank.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandoverBank> mapFromJson(dynamic json) {
    final map = <String, HandoverBank>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandoverBank.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandoverBank-objects as value to a dart map
  static Map<String, List<HandoverBank>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandoverBank>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandoverBank.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{};
}
