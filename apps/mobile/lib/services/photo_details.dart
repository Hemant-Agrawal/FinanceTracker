import 'dart:typed_data';

/// A JPG or PNG without what a phone hides in a photo, such as where and when it was taken. Only which way is up stays.
/// Empty for anything else.
Uint8List? withoutDetails(Uint8List photo) {
  if (_starts(photo, const [0xff, 0xd8, 0xff])) return _jpeg(photo);
  if (_starts(photo, const [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return _png(photo);
  return null;
}

bool _starts(Uint8List bytes, List<int> with_, [int at = 0]) {
  if (bytes.length < at + with_.length) return false;
  for (final (index, byte) in with_.indexed) {
    if (bytes[at + index] != byte) return false;
  }
  return true;
}

const _exif = [0x45, 0x78, 0x69, 0x66, 0, 0];

/// The parts of a JPG each start with ff, their kind and their length. The picture itself comes last.
Uint8List? _jpeg(Uint8List photo) {
  final data = ByteData.sublistView(photo);
  final kept = BytesBuilder(copy: false)..add(const [0xff, 0xd8]);
  final pieces = BytesBuilder(copy: false);
  int? turn;
  var at = 2;
  while (at + 4 <= photo.length) {
    if (photo[at] != 0xff) return null;
    final kind = photo[at + 1];
    final end = at + 2 + data.getUint16(at + 2);
    if (end > photo.length) return null;
    if (kind == 0xe1 && _starts(photo, _exif, at + 4)) turn ??= _turnOf(Uint8List.sublistView(photo, at + 10, end));
    // Of the parts for apps, only those about colors are needed to draw it. Comments are not.
    final isHidden = (kind >= 0xe1 && kind <= 0xef && kind != 0xe2 && kind != 0xee) || kind == 0xfe;
    if (!isHidden) pieces.add(Uint8List.sublistView(photo, at, end));
    at = end;
    if (kind != 0xda) continue;
    // Some phones hang more behind the end of the picture.
    final last = _endOf(photo, at);
    if (turn != null && turn > 1 && turn <= 8) kept.add(_turned(turn));
    kept
      ..add(pieces.takeBytes())
      ..add(Uint8List.sublistView(photo, at, last));
    return kept.takeBytes();
  }
  return null;
}

/// Behind the mark that ends the picture. Inside the picture, ff is always followed by 0 or a mark to start over, or by
/// another part of the same picture.
int _endOf(Uint8List photo, int from) {
  for (var at = from; at + 1 < photo.length; at++) {
    if (photo[at] == 0xff && photo[at + 1] == 0xd9) return at + 2;
  }
  return photo.length;
}

/// Which way is up, as 1 to 8, from the list of details.
int? _turnOf(Uint8List details) {
  final data = ByteData.sublistView(details);
  if (details.length < 14) return null;
  final order = details[0] == 0x49 ? Endian.little : Endian.big;
  final start = data.getUint32(4, order);
  if (start + 2 > details.length) return null;
  final count = data.getUint16(start, order);
  for (var index = 0; index < count; index++) {
    final at = start + 2 + index * 12;
    if (at + 12 > details.length) return null;
    if (data.getUint16(at, order) == 0x0112) return data.getUint16(at + 8, order);
  }
  return null;
}

/// A list of details with nothing but which way is up.
List<int> _turned(int turn) => [
  ...const [0xff, 0xe1, 0, 34],
  ..._exif,
  ...const [0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1],
  ...[0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0],
  ...const [0, 0, 0, 0],
];

const _written = {'eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'};

/// The parts of a PNG each have a length, a name, and a sum at the end.
Uint8List? _png(Uint8List photo) {
  final data = ByteData.sublistView(photo);
  final kept = BytesBuilder(copy: false)..add(Uint8List.sublistView(photo, 0, 8));
  var at = 8;
  while (at + 12 <= photo.length) {
    final end = at + 12 + data.getUint32(at);
    if (end > photo.length) return null;
    final name = String.fromCharCodes(photo, at + 4, at + 8);
    if (!_written.contains(name)) kept.add(Uint8List.sublistView(photo, at, end));
    if (name == 'IEND') return kept.takeBytes();
    at = end;
  }
  return null;
}
