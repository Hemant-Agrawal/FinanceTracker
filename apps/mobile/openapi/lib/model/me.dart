//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Me {
  /// Returns a new [Me] instance.
  Me({
    required this.version,
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    required this.mustChangePassword,
    required this.twoFactor,
    this.spaces = const [],
    this.features = const {},
    this.muted = const [],
    required this.reminders,
    required this.country,
    required this.currency,
  });

  /// Of the app that runs on the server.
  String version;

  String id;

  String name;

  String email;

  ServerRole role;

  /// Still has the password an admin made. Every other route refuses until they choose their own in the browser.
  bool mustChangePassword;

  /// Logging in also needs a code from an authenticator app.
  bool twoFactor;

  List<Space> spaces;

  /// Which parts of the app are on, by their key.
  Map<String, bool> features;

  /// Kinds of notifications this person turned off.
  List<NotificationCategory> muted;

  ReminderSettings reminders;

  /// Two letters, such as IN. Empty until someone chooses.
  String? country;

  /// Totals are also shown in it.
  String currency;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Me &&
          other.version == version &&
          other.id == id &&
          other.name == name &&
          other.email == email &&
          other.role == role &&
          other.mustChangePassword == mustChangePassword &&
          other.twoFactor == twoFactor &&
          _deepEquality.equals(other.spaces, spaces) &&
          _deepEquality.equals(other.features, features) &&
          _deepEquality.equals(other.muted, muted) &&
          other.reminders == reminders &&
          other.country == country &&
          other.currency == currency;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (version.hashCode) +
      (id.hashCode) +
      (name.hashCode) +
      (email.hashCode) +
      (role.hashCode) +
      (mustChangePassword.hashCode) +
      (twoFactor.hashCode) +
      (spaces.hashCode) +
      (features.hashCode) +
      (muted.hashCode) +
      (reminders.hashCode) +
      (country == null ? 0 : country!.hashCode) +
      (currency.hashCode);

  @override
  String toString() =>
      'Me[version=$version, id=$id, name=$name, email=$email, role=$role, mustChangePassword=$mustChangePassword, twoFactor=$twoFactor, spaces=$spaces, features=$features, muted=$muted, reminders=$reminders, country=$country, currency=$currency]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'version'] = this.version;

    json[r'id'] = this.id;

    json[r'name'] = this.name;

    json[r'email'] = this.email;

    json[r'role'] = this.role;

    json[r'mustChangePassword'] = this.mustChangePassword;

    json[r'twoFactor'] = this.twoFactor;

    json[r'spaces'] = this.spaces;

    json[r'features'] = this.features;

    json[r'muted'] = this.muted;

    json[r'reminders'] = this.reminders;
    if (this.country != null) {
      json[r'country'] = this.country;
    } else {
      json[r'country'] = null;
    }

    json[r'currency'] = this.currency;
    return json;
  }

  /// Returns a new [Me] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Me? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'version'), 'Required key "Me[version]" is missing from JSON.');
        assert(json[r'version'] != null, 'Required key "Me[version]" has a null value in JSON.');
        assert(json.containsKey(r'id'), 'Required key "Me[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Me[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Me[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Me[name]" has a null value in JSON.');
        assert(json.containsKey(r'email'), 'Required key "Me[email]" is missing from JSON.');
        assert(json[r'email'] != null, 'Required key "Me[email]" has a null value in JSON.');
        assert(json.containsKey(r'role'), 'Required key "Me[role]" is missing from JSON.');
        assert(json[r'role'] != null, 'Required key "Me[role]" has a null value in JSON.');
        assert(json.containsKey(r'mustChangePassword'), 'Required key "Me[mustChangePassword]" is missing from JSON.');
        assert(json[r'mustChangePassword'] != null, 'Required key "Me[mustChangePassword]" has a null value in JSON.');
        assert(json.containsKey(r'twoFactor'), 'Required key "Me[twoFactor]" is missing from JSON.');
        assert(json[r'twoFactor'] != null, 'Required key "Me[twoFactor]" has a null value in JSON.');
        assert(json.containsKey(r'spaces'), 'Required key "Me[spaces]" is missing from JSON.');
        assert(json[r'spaces'] != null, 'Required key "Me[spaces]" has a null value in JSON.');
        assert(json.containsKey(r'features'), 'Required key "Me[features]" is missing from JSON.');
        assert(json[r'features'] != null, 'Required key "Me[features]" has a null value in JSON.');
        assert(json.containsKey(r'muted'), 'Required key "Me[muted]" is missing from JSON.');
        assert(json[r'muted'] != null, 'Required key "Me[muted]" has a null value in JSON.');
        assert(json.containsKey(r'reminders'), 'Required key "Me[reminders]" is missing from JSON.');
        assert(json[r'reminders'] != null, 'Required key "Me[reminders]" has a null value in JSON.');
        assert(json.containsKey(r'country'), 'Required key "Me[country]" is missing from JSON.');
        assert(json.containsKey(r'currency'), 'Required key "Me[currency]" is missing from JSON.');
        assert(json[r'currency'] != null, 'Required key "Me[currency]" has a null value in JSON.');
        return true;
      }());

      return Me(
        version: mapValueOfType<String>(json, r'version')!,
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        email: mapValueOfType<String>(json, r'email')!,
        role: ServerRole.fromJson(json[r'role'])!,
        mustChangePassword: mapValueOfType<bool>(json, r'mustChangePassword')!,
        twoFactor: mapValueOfType<bool>(json, r'twoFactor')!,
        spaces: Space.listFromJson(json[r'spaces']),
        features: mapCastOfType<String, bool>(json, r'features')!,
        muted: NotificationCategory.listFromJson(json[r'muted']),
        reminders: ReminderSettings.fromJson(json[r'reminders'])!,
        country: mapValueOfType<String>(json, r'country'),
        currency: mapValueOfType<String>(json, r'currency')!,
      );
    }
    return null;
  }

  static List<Me> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Me>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Me.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Me> mapFromJson(dynamic json) {
    final map = <String, Me>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Me.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Me-objects as value to a dart map
  static Map<String, List<Me>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Me>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Me.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'version',
    'id',
    'name',
    'email',
    'role',
    'mustChangePassword',
    'twoFactor',
    'spaces',
    'features',
    'muted',
    'reminders',
    'country',
    'currency',
  };
}
