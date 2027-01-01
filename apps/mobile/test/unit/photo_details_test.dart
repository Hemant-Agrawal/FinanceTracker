import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:richebutler/services/photo_details.dart';

List<int> _part(int kind, List<int> content) => [
  0xff,
  kind,
  (content.length + 2) >> 8,
  (content.length + 2) & 0xff,
  ...content,
];

/// Details as a phone writes them, with the lower half of each number first: which way is up, and a place.
List<int> _details(int turn) => [
  ...ascii.encode('Exif'), 0, 0, //
  0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0,
  0x12, 0x01, 3, 0, 1, 0, 0, 0, turn, 0, 0, 0,
  0, 0, 0, 0,
  ...ascii.encode('12.9716N'),
];

void main() {
  final table = _part(0xdb, List.filled(64, 7));
  final colors = _part(0xe2, ascii.encode('ICC_PROFILE'));
  final start = _part(0xda, [1, 2, 3]);
  const picture = [10, 0xff, 0, 11, 0xff, 0xd0, 12];

  Uint8List photo(int turn) => Uint8List.fromList([
    0xff, 0xd8, //
    ..._part(0xe1, _details(turn)),
    ..._part(0xe1, ascii.encode('http://ns.adobe.com/xap/1.0/ Bengaluru')),
    ..._part(0xfe, ascii.encode('a comment')),
    ...colors,
    ...table,
    ...start,
    ...picture,
    0xff, 0xd9,
    ...ascii.encode('a film behind the picture'),
  ]);

  test('takes what a phone hides out of a JPG, and keeps what it needs to be drawn', () {
    expect(withoutDetails(photo(1)), [0xff, 0xd8, ...colors, ...table, ...start, ...picture, 0xff, 0xd9]);
  });

  test('keeps which way is up, and nothing else', () {
    final clean = withoutDetails(photo(6))!;
    final text = latin1.decode(clean);
    expect(text, isNot(anyOf(contains('12.9716N'), contains('Bengaluru'), contains('film'))));
    expect(text, contains('Exif'));
    // The same answer when it is read again.
    expect(withoutDetails(clean), clean);
    expect(clean.length, withoutDetails(photo(1))!.length + 36);
  });

  test('takes written words out of a PNG', () {
    List<int> piece(String name, List<int> content) => [
      0, 0, 0, content.length, //
      ...ascii.encode(name),
      ...content,
      1, 2, 3, 4,
    ];
    const head = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    final data = [
      ...piece('IDAT', [1, 2]),
      ...piece('IEND', []),
    ];
    final given = Uint8List.fromList([...head, ...piece('tEXt', ascii.encode('place')), ...data, 9]);
    expect(withoutDetails(given), [...head, ...data]);
  });

  test('says nothing for what it does not know or what is broken', () {
    expect(withoutDetails(Uint8List.fromList(ascii.encode('GIF89a'))), isNull);
    expect(withoutDetails(Uint8List.fromList(const [0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff])), isNull);
    expect(withoutDetails(Uint8List(0)), isNull);
  });
}
