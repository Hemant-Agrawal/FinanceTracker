import 'dart:convert';
import 'dart:io';
import 'dart:ui';

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/version.dart';

/// Things that would drift apart without anyone noticing.
void main() {
  test('the client was made from the API description there is now', () {
    final spec = File('../../packages/contract/openapi.json').readAsBytesSync();
    expect(
      File('openapi/spec.sha256').readAsStringSync().trim(),
      '${sha256.convert(spec)}',
      reason: 'Run tool/generate-client.sh and commit what it changes.',
    );
  });

  test('the version is that of pubspec.yaml', () {
    expect(File('pubspec.yaml').readAsStringSync(), contains(RegExp('^version: $appVersion\\+', multiLine: true)));
  });

  test('knows which servers are too old', () {
    expect(isTooOld(oldestServer), isFalse);
    expect(isTooOld('0.3.13'), isFalse);
    expect(isTooOld('1.0.0'), isFalse);
    expect(isTooOld('0.3.11'), isTrue);
    expect(isTooOld('0.2.12'), isTrue);
    expect(isTooOld('develop'), isFalse);
  });

  test('the colours are those of docs/DESIGN.md', () {
    final table = RegExp(r'^\| (\w+) +\| `#(\w{6})` \| `#(\w{6})` \|$', multiLine: true);
    final design = {
      for (final match in table.allMatches(File('../../docs/DESIGN.md').readAsStringSync()))
        match[1]!: (_color(match[2]!), _color(match[3]!)),
    };
    List<Color> of(AppColors colors) => [
      colors.page,
      colors.surface,
      colors.line,
      colors.ink,
      colors.muted,
      colors.accent,
      colors.gain,
      colors.loss,
      colors.due,
    ];
    const roles = ['Page', 'Surface', 'Line', 'Ink', 'Muted', 'Accent', 'Gain', 'Loss', 'Due'];
    for (final (index, role) in roles.indexed) {
      expect((of(AppColors.light)[index], of(AppColors.dark)[index]), design[role], reason: role);
    }
  });

  test('the colours of charts are those of the browser', () {
    final series = RegExp(r'--series-\d: #(\w{6});').allMatches(File('../web/src/styles.css').readAsStringSync());
    expect([...AppColors.light.series, ...AppColors.dark.series], series.map((match) => _color(match[1]!)));
  });

  group('the texts', () {
    Map<String, String> read(String language) => {
      for (final MapEntry(:key, :value)
          in (jsonDecode(File('lib/l10n/app_$language.arb').readAsStringSync()) as Map<String, Object?>).entries)
        if (!key.startsWith('@')) key: value! as String,
    };
    Set<String> places(String text) => {for (final match in RegExp(r'\{\w+\}').allMatches(text)) match[0]!};
    final english = read('en');

    for (final language in ['hi', 'de', 'es', 'fr']) {
      test('are all there in $language, with every place for a value', () {
        final texts = read(language);
        expect(texts.keys.toSet(), english.keys.toSet());
        for (final MapEntry(:key, :value) in texts.entries) {
          expect(value.trim(), isNotEmpty, reason: key);
          expect(places(value), places(english[key]!), reason: key);
        }
      });
    }
  });
}

Color _color(String hex) => Color(int.parse('FF$hex', radix: 16));
