import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:richebutler/api/server_address.dart';

/// Where the server answers in the home network, and what the app needs to recognise it there.
class HomeAddress {
  const HomeAddress({required this.address, required this.userId, required this.key});

  final ServerAddress address;

  /// Whose [key] it is.
  final String userId;

  /// Known to the server and this device. It is as secret as the login.
  final String key;

  /// Whether the server that answered [nonce] knows the key too.
  bool isProvenBy(String proof, {required String nonce, required String origin}) =>
      '${Hmac(sha256, utf8.encode(key)).convert(utf8.encode('$nonce\n$origin'))}' == _hex(proof);

  static String? _hex(String proof) {
    try {
      return '${Digest(base64Url.decode(base64Url.normalize(proof)))}';
    } on FormatException {
      return null;
    }
  }

  static HomeAddress? fromJson(Object? json) => switch (json) {
    {'address': final String text, 'userId': final String userId, 'key': final String key} =>
      switch (ServerAddress.parse(text)) {
        final address? => HomeAddress(address: address, userId: userId, key: key),
        null => null,
      },
    _ => null,
  };

  Map<String, String> toJson() => {'address': address.origin, 'userId': userId, 'key': key};
}
