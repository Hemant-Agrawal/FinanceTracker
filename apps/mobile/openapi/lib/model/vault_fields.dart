//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class VaultFields {
  /// Returns a new [VaultFields] instance.
  VaultFields({
    this.accountNumber,
    this.ifsc,
    this.branch,
    this.customerId,
    this.upiId,
    this.phone,
    this.nominee,
    this.number,
    this.expiry,
    this.holderName,
    this.note,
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
  String? upiId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? phone;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? nominee;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? number;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? expiry;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? holderName;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? note;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VaultFields &&
          other.accountNumber == accountNumber &&
          other.ifsc == ifsc &&
          other.branch == branch &&
          other.customerId == customerId &&
          other.upiId == upiId &&
          other.phone == phone &&
          other.nominee == nominee &&
          other.number == number &&
          other.expiry == expiry &&
          other.holderName == holderName &&
          other.note == note;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountNumber == null ? 0 : accountNumber!.hashCode) +
      (ifsc == null ? 0 : ifsc!.hashCode) +
      (branch == null ? 0 : branch!.hashCode) +
      (customerId == null ? 0 : customerId!.hashCode) +
      (upiId == null ? 0 : upiId!.hashCode) +
      (phone == null ? 0 : phone!.hashCode) +
      (nominee == null ? 0 : nominee!.hashCode) +
      (number == null ? 0 : number!.hashCode) +
      (expiry == null ? 0 : expiry!.hashCode) +
      (holderName == null ? 0 : holderName!.hashCode) +
      (note == null ? 0 : note!.hashCode);

  @override
  String toString() =>
      'VaultFields[accountNumber=$accountNumber, ifsc=$ifsc, branch=$branch, customerId=$customerId, upiId=$upiId, phone=$phone, nominee=$nominee, number=$number, expiry=$expiry, holderName=$holderName, note=$note]';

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
    if (this.upiId != null) {
      json[r'upiId'] = this.upiId;
    }
    if (this.phone != null) {
      json[r'phone'] = this.phone;
    }
    if (this.nominee != null) {
      json[r'nominee'] = this.nominee;
    }
    if (this.number != null) {
      json[r'number'] = this.number;
    }
    if (this.expiry != null) {
      json[r'expiry'] = this.expiry;
    }
    if (this.holderName != null) {
      json[r'holderName'] = this.holderName;
    }
    if (this.note != null) {
      json[r'note'] = this.note;
    }
    return json;
  }

  /// Returns a new [VaultFields] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static VaultFields? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        return true;
      }());

      return VaultFields(
        accountNumber: mapValueOfType<String>(json, r'accountNumber'),
        ifsc: mapValueOfType<String>(json, r'ifsc'),
        branch: mapValueOfType<String>(json, r'branch'),
        customerId: mapValueOfType<String>(json, r'customerId'),
        upiId: mapValueOfType<String>(json, r'upiId'),
        phone: mapValueOfType<String>(json, r'phone'),
        nominee: mapValueOfType<String>(json, r'nominee'),
        number: mapValueOfType<String>(json, r'number'),
        expiry: mapValueOfType<String>(json, r'expiry'),
        holderName: mapValueOfType<String>(json, r'holderName'),
        note: mapValueOfType<String>(json, r'note'),
      );
    }
    return null;
  }

  static List<VaultFields> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <VaultFields>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = VaultFields.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, VaultFields> mapFromJson(dynamic json) {
    final map = <String, VaultFields>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = VaultFields.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of VaultFields-objects as value to a dart map
  static Map<String, List<VaultFields>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<VaultFields>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = VaultFields.listFromJson(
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
