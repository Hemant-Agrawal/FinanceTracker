import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:crypto/crypto.dart';

/// Talks to the development server beside the app: to set something up, and to see what really arrived there.
class DevServer {
  DevServer(this.origin);

  final String origin;
  final cookies = <String, String>{};
  final _http = HttpClient();

  Future<Object?> send(String method, String path, [Map<String, Object?>? body]) async {
    final request = await _http.openUrl(method, Uri.parse('$origin/api$path'));
    request.headers
      ..set('origin', origin)
      ..set('cookie', [for (final MapEntry(:key, :value) in cookies.entries) '$key=$value'].join('; '));
    if (body != null) {
      request.headers.contentType = ContentType.json;
      request.write(jsonEncode(body));
    }
    final response = await request.close();
    final text = await utf8.decodeStream(response);
    if (response.statusCode >= 400) throw StateError('$method $path: ${response.statusCode} $text');
    for (final cookie in response.cookies) {
      cookies[cookie.name] = cookie.value;
    }
    return text.isEmpty ? null : jsonDecode(text);
  }

  Future<void> signIn(String email, String password) async {
    try {
      await send('POST', '/auth/sign-in/email', {'email': email, 'password': password});
    } on StateError catch (error) {
      if (!error.message.contains(': 429 ')) rethrow;
      // Five tries a minute, also for tests.
      await Future<void>.delayed(const Duration(seconds: 61));
      await signIn(email, password);
    }
  }

  /// What is in an account, in paise.
  Future<int> balanceOf(String name) async {
    final accounts = (await send('GET', '/accounts'))! as List<Object?>;
    final account = accounts.cast<Map<String, Object?>>().firstWhere((account) => account['name'] == name);
    return account['balance']! as int;
  }

  /// Turns two-factor codes on. Gives the secret for [codeOf], and the backup codes.
  Future<(String, List<String>)> useTwoFactor(String password) async {
    final answer = (await send('POST', '/auth/two-factor/enable', {'password': password}))! as Map<String, Object?>;
    final secret = Uri.parse(answer['totpURI']! as String).queryParameters['secret']!;
    await send('POST', '/auth/two-factor/verify-totp', {'code': codeOf(secret)});
    return (secret, (answer['backupCodes']! as List<Object?>).cast<String>());
  }

  Future<void> stopTwoFactor(String password) => send('POST', '/auth/two-factor/disable', {'password': password});
}

/// What an authenticator app shows now for a secret.
String codeOf(String secret) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  final bits = [
    for (final letter in secret.replaceAll('=', '').split('')) letters.indexOf(letter).toRadixString(2).padLeft(5, '0'),
  ].join();
  final key = [for (var i = 0; i + 8 <= bits.length; i += 8) int.parse(bits.substring(i, i + 8), radix: 2)];
  final step = DateTime.now().millisecondsSinceEpoch ~/ 30000;
  final hash = Hmac(sha1, key).convert(Uint8List(8)..buffer.asByteData().setUint32(4, step)).bytes;
  final at = hash.last & 15;
  final number = ByteData.sublistView(Uint8List.fromList(hash), at, at + 4).getUint32(0) & 0x7fffffff;
  return '${number % 1000000}'.padLeft(6, '0');
}
