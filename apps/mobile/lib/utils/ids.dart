import 'dart:math';

final _random = Random.secure();

/// UUID version 7, the kind the server makes itself. Known before anything is sent, so sending twice adds it once.
String newId({DateTime? now}) {
  final time = (now ?? DateTime.now()).millisecondsSinceEpoch;
  final bytes = [
    for (var shift = 40; shift >= 0; shift -= 8) (time >> shift) & 0xff,
    for (var i = 0; i < 10; i++) _random.nextInt(256),
  ];
  bytes[6] = 0x70 | (bytes[6] & 0x0f);
  bytes[8] = 0x80 | (bytes[8] & 0x3f);
  final hex = bytes.map((byte) => byte.toRadixString(16).padLeft(2, '0')).join();
  return [
    hex.substring(0, 8),
    hex.substring(8, 12),
    hex.substring(12, 16),
    hex.substring(16, 20),
    hex.substring(20),
  ].join('-');
}
