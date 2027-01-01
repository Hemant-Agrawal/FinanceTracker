import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:richebutler/api/home_address.dart';
import 'package:richebutler/api/server_address.dart';
import 'package:shared_preferences/shared_preferences.dart';

typedef SavedServer = ({ServerAddress address, Map<String, String> cookies, HomeAddress? home});

/// What stays on the device: the server with its session, and how the app looks. The session is as good as a password,
/// so all of it is in the Keychain of iOS or encrypted with the Keystore of Android, and in no backup.
class StorageService {
  StorageService([FlutterSecureStorage? storage])
    : _storage =
          storage ??
          const FlutterSecureStorage(
            iOptions: IOSOptions(accessibility: KeychainAccessibility.first_unlock_this_device),
          );

  final FlutterSecureStorage _storage;

  static const _server = 'server';
  static const _look = 'look';

  static const _isInstalled = 'isInstalled';

  /// The Keychain of iOS stays when someone deletes the app. Whoever installs it again would be signed in. The mark goes
  /// away with the app, so without it, whatever is there belongs to an app that was deleted.
  Future<void> clearAfterInstall() async {
    final marks = await SharedPreferences.getInstance();
    if (marks.getBool(_isInstalled) ?? false) return;
    await _storage.deleteAll();
    await marks.setBool(_isInstalled, true);
  }

  Future<SavedServer?> readServer() async {
    final saved = await _read(_server);
    final address = ServerAddress.parse('${saved?['address']}');
    final cookies = saved?['cookies'];
    if (address == null || cookies is! Map) return null;
    return (
      address: address,
      cookies: {for (final MapEntry(:key, :value) in cookies.entries) '$key': '$value'},
      home: HomeAddress.fromJson(saved?['home']),
    );
  }

  Future<void> writeServer(ServerAddress address, Map<String, String> cookies, {HomeAddress? home}) =>
      _storage.write(key: _server, value: jsonEncode({'address': address.origin, 'cookies': cookies, 'home': ?home}));

  Future<void> forgetServer() => _storage.delete(key: _server);

  Future<Map<String, Object?>> readLook() async => await _read(_look) ?? const {};

  Future<void> writeLook(Map<String, Object?> look) => _storage.write(key: _look, value: jsonEncode(look));

  /// Whatever cannot be read, such as after a move to another phone, counts as not there.
  Future<Map<String, Object?>?> _read(String key) async {
    try {
      final text = await _storage.read(key: key);
      final value = text == null ? null : jsonDecode(text);
      return value is Map<String, Object?> ? value : null;
    } on Exception {
      return null;
    }
  }
}
