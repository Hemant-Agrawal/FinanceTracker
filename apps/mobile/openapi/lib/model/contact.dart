//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Contact {
  /// Returns a new [Contact] instance.
  Contact({
    required this.id,
    required this.name,
    required this.email,
    required this.connected,
  });

  String id;

  String name;

  String email;

  /// Without it, they only share a space or group.
  bool connected;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Contact && other.id == id && other.name == name && other.email == email && other.connected == connected;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (name.hashCode) + (email.hashCode) + (connected.hashCode);

  @override
  String toString() => 'Contact[id=$id, name=$name, email=$email, connected=$connected]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'name'] = this.name;

    json[r'email'] = this.email;

    json[r'connected'] = this.connected;
    return json;
  }

  /// Returns a new [Contact] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Contact? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Contact[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Contact[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Contact[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Contact[name]" has a null value in JSON.');
        assert(json.containsKey(r'email'), 'Required key "Contact[email]" is missing from JSON.');
        assert(json[r'email'] != null, 'Required key "Contact[email]" has a null value in JSON.');
        assert(json.containsKey(r'connected'), 'Required key "Contact[connected]" is missing from JSON.');
        assert(json[r'connected'] != null, 'Required key "Contact[connected]" has a null value in JSON.');
        return true;
      }());

      return Contact(
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        email: mapValueOfType<String>(json, r'email')!,
        connected: mapValueOfType<bool>(json, r'connected')!,
      );
    }
    return null;
  }

  static List<Contact> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Contact>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Contact.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Contact> mapFromJson(dynamic json) {
    final map = <String, Contact>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Contact.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Contact-objects as value to a dart map
  static Map<String, List<Contact>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Contact>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Contact.listFromJson(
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
    'name',
    'email',
    'connected',
  };
}
