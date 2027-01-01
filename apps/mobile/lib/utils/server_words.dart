import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/foundation.dart' show SynchronousFuture;
import 'package:flutter/services.dart' show rootBundle;
import 'package:flutter/widgets.dart';
import 'package:richebutler/l10n/generated/texts.dart';

/// The server speaks English. This knows its sentences in the language of the app, from the same translations as the
/// website. The files are made with `npm run words -w @richebutler/web`.
class ServerWords {
  ServerWords(this._texts);

  final Map<String, String> _texts;
  static final _place = RegExp(r'\{(\w+)\}');

  /// The ones that say most come first, so that a short pattern does not swallow a longer one.
  late final List<({RegExp pattern, List<String> names, String text})> _patterns = [
    for (final MapEntry(:key, value: text) in _texts.entries)
      if (key.contains('{'))
        (
          pattern: RegExp('^${key.split(_place).map(RegExp.escape).join('(.+?)')}\$', dotAll: true),
          names: [for (final match in _place.allMatches(key)) match[1]!],
          text: text,
        ),
  ]..sort((a, b) => b.pattern.pattern.length - a.pattern.pattern.length);

  /// The same as `translated` in apps/web/src/lib/i18n.ts. What it does not know stays as it is.
  String translate(String message) {
    if (_texts[message] case final text?) return text;
    for (final (:pattern, :names, :text) in _patterns) {
      final match = pattern.firstMatch(message);
      if (match == null) continue;
      // What stands in a place can be a word of the server too, such as "owners and editors".
      return text.replaceAllMapped(_place, (place) {
        final name = place[1]!;
        final part = match[names.indexOf(name) + 1] ?? '';
        return (name == 'category' ? _texts['$part|category'] : null) ?? _texts[part] ?? part;
      });
    }
    // Some messages are several sentences that were put together.
    final sentences = message.split(RegExp(r'(?<=[.?!]) (?=\S)'));
    return sentences.length > 1 ? sentences.map(translate).join(' ') : message;
  }
}

final _loaded = <String, ServerWords>{};

/// What the server said, in the language of the app.
String serverText(Texts texts, String message) => _loaded[texts.localeName]?.translate(message) ?? message;

/// Reads a file of words. Not as a text, because a large one would be read by another isolate, which tests do not wait
/// for.
Future<Map<String, Object?>> readWords(String name) async {
  final data = await rootBundle.load('assets/words/$name.json');
  return jsonDecode(utf8.decode(Uint8List.sublistView(data))) as Map<String, Object?>;
}

/// Has the words ready before the first page is drawn in a language.
class ServerWordsDelegate extends LocalizationsDelegate<ServerWords> {
  const ServerWordsDelegate();

  @override
  bool isSupported(Locale locale) => true;

  @override
  Future<ServerWords> load(Locale locale) {
    final language = locale.languageCode;
    if (language == 'en') return SynchronousFuture(ServerWords(const {}));
    if (_loaded[language] case final words?) return SynchronousFuture(words);
    return readWords(language).then((texts) => _loaded[language] = ServerWords(texts.cast()));
  }

  @override
  bool shouldReload(ServerWordsDelegate old) => false;
}
