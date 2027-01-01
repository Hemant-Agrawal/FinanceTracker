//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ReminderSettings {
  /// Returns a new [ReminderSettings] instance.
  ReminderSettings({
    required this.timezone,
    required this.hour,
    required this.email,
    required this.showAmounts,
  });

  String timezone;

  /// Hour of the day for the daily summary, 0 to 23.
  int hour;

  bool email;

  /// Whether emails may contain amounts.
  bool showAmounts;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReminderSettings &&
          other.timezone == timezone &&
          other.hour == hour &&
          other.email == email &&
          other.showAmounts == showAmounts;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (timezone.hashCode) + (hour.hashCode) + (email.hashCode) + (showAmounts.hashCode);

  @override
  String toString() => 'ReminderSettings[timezone=$timezone, hour=$hour, email=$email, showAmounts=$showAmounts]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'timezone'] = this.timezone;

    json[r'hour'] = this.hour;

    json[r'email'] = this.email;

    json[r'showAmounts'] = this.showAmounts;
    return json;
  }

  /// Returns a new [ReminderSettings] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ReminderSettings? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'timezone'), 'Required key "ReminderSettings[timezone]" is missing from JSON.');
        assert(json[r'timezone'] != null, 'Required key "ReminderSettings[timezone]" has a null value in JSON.');
        assert(json.containsKey(r'hour'), 'Required key "ReminderSettings[hour]" is missing from JSON.');
        assert(json[r'hour'] != null, 'Required key "ReminderSettings[hour]" has a null value in JSON.');
        assert(json.containsKey(r'email'), 'Required key "ReminderSettings[email]" is missing from JSON.');
        assert(json[r'email'] != null, 'Required key "ReminderSettings[email]" has a null value in JSON.');
        assert(json.containsKey(r'showAmounts'), 'Required key "ReminderSettings[showAmounts]" is missing from JSON.');
        assert(json[r'showAmounts'] != null, 'Required key "ReminderSettings[showAmounts]" has a null value in JSON.');
        return true;
      }());

      return ReminderSettings(
        timezone: mapValueOfType<String>(json, r'timezone')!,
        hour: mapValueOfType<int>(json, r'hour')!,
        email: mapValueOfType<bool>(json, r'email')!,
        showAmounts: mapValueOfType<bool>(json, r'showAmounts')!,
      );
    }
    return null;
  }

  static List<ReminderSettings> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ReminderSettings>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ReminderSettings.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ReminderSettings> mapFromJson(dynamic json) {
    final map = <String, ReminderSettings>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ReminderSettings.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ReminderSettings-objects as value to a dart map
  static Map<String, List<ReminderSettings>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ReminderSettings>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ReminderSettings.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'timezone',
    'hour',
    'email',
    'showAmounts',
  };
}
