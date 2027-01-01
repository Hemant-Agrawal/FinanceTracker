import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:flutter/services.dart' show rootBundle;
import 'package:richebutler/services/phone_files.dart';
import 'package:webview_flutter/webview_flutter.dart';

enum ReaderTrouble {
  /// It is protected, and no password or a wrong one was given.
  password,

  /// It opened, and there is no list of payments in it. It may be a scan.
  noTransactions,

  /// It is a receipt and not a statement. It was read already.
  receipt,
  other,
}

/// A file could not be read. The message says why, in the language of the app.
class ReaderFailure implements Exception {
  const ReaderFailure(this.trouble, this.message, {this.receipt});

  final ReaderTrouble trouble;
  final String message;
  final Map<String, Object?>? receipt;
}

/// The reader itself does not work on this phone.
class ReaderBroken implements Exception {
  const ReaderBroken();
}

/// Has a file read on the phone. What the tasks are and need is in apps/web/src/phone-reader/tasks.ts.
abstract interface class FileReader {
  Future<Object?> run(String task, Map<String, Object?> given, {PhoneFile? file});

  void close();
}

/// Runs the code that reads files in the browser, so a statement reads the same everywhere. It runs in a page that
/// nobody sees, comes with the app, and has no way to the network.
class WebFileReader implements FileReader {
  WebFileReader(this.language);

  final String language;

  static const _page =
      '<!DOCTYPE html><html><head><meta http-equiv="Content-Security-Policy" '
      "content=\"default-src 'none'; img-src data: blob:; font-src data: blob:\"></head><body></body></html>";

  /// Longer texts are slow to hand over in one piece. A multiple of three, so each piece is whole base64.
  static const _piece = 300 * 1024;
  static const _patienceToStart = Duration(seconds: 30);

  /// A scan of twenty pages takes an old phone a while to draw.
  static const _patience = Duration(minutes: 3);

  Future<WebViewController>? _started;

  /// Held from the first moment. While the page loads, nothing else points to it, and Dart would clean it up together
  /// with the page that is still starting. Then the answer would never come.
  WebViewController? _controller;
  var _ready = Completer<void>();
  final _waiting = <int, Completer<Object?>>{};
  final _answers = <int, StringBuffer>{};
  int _last = 0;
  PhoneFile? _held;

  /// One after the other, because there is one file at a time.
  Future<void> _before = Future.value();

  Future<WebViewController> _start() async {
    final loaded = Completer<void>();
    _ready = Completer<void>();
    final controller = _controller = WebViewController();
    await controller.setJavaScriptMode(JavaScriptMode.unrestricted);
    await controller.setNavigationDelegate(
      NavigationDelegate(
        onPageFinished: (_) {
          if (!loaded.isCompleted) loaded.complete();
        },
        onNavigationRequest: (request) =>
            request.url.startsWith(RegExp('about:|data:')) ? NavigationDecision.navigate : NavigationDecision.prevent,
      ),
    );
    await controller.addJavaScriptChannel('Phone', onMessageReceived: (message) => _take(message.message));
    await controller.loadHtmlString(_page);
    await loaded.future;
    await controller.runJavaScript('window.readerLanguage = ${jsonEncode(language)};');
    for (final name in ['pdf', 'main']) {
      await controller.runJavaScript(await rootBundle.loadString('assets/reader/$name.js', cache: false));
    }
    await _ready.future;
    return controller;
  }

  void _take(String message) {
    final {'id': id as int, 'isLast': isLast as bool, 'text': text as String} =
        jsonDecode(message) as Map<String, Object?>;
    (_answers[id] ??= StringBuffer()).write(text);
    if (!isLast) return;
    final answer = jsonDecode('${_answers.remove(id)}') as Map<String, Object?>;
    if (id == 0) {
      if (!_ready.isCompleted) _ready.complete();
      return;
    }
    final waiting = _waiting.remove(id);
    if (answer['problem'] case final Map<String, Object?> problem) {
      waiting?.completeError(
        ReaderFailure(
          ReaderTrouble.values.asNameMap()[problem['kind']] ?? ReaderTrouble.other,
          '${problem['message']}',
          receipt: problem['receipt'] as Map<String, Object?>?,
        ),
      );
    } else {
      waiting?.complete(answer['answer']);
    }
  }

  @override
  Future<Object?> run(String task, Map<String, Object?> given, {PhoneFile? file}) {
    final result = _before.then((_) => _run(task, given, file));
    _before = result.then<void>((_) {}, onError: (_) {});
    return result;
  }

  Future<Object?> _run(String task, Map<String, Object?> given, PhoneFile? file) async {
    final id = ++_last;
    try {
      final page = await (_started ??= _start()).timeout(_patienceToStart);
      if (file != null && file != _held) {
        for (var at = 0; at < file.bytes.length; at += _piece) {
          final piece = file.bytes.sublist(at, min(at + _piece, file.bytes.length));
          await page.runJavaScript('reader.add("${base64Encode(piece)}");');
        }
        await page.runJavaScript('reader.hold(${jsonEncode(file.name)}, ${jsonEncode(file.type)});');
        _held = file;
      }
      final answer = _waiting[id] = Completer<Object?>();
      await page.runJavaScript('reader.run($id, ${jsonEncode(task)}, ${jsonEncode(given)});');
      return await answer.future.timeout(_patience);
    } on ReaderFailure {
      rethrow;
    } on Exception {
      // Also an engine that is too old for it. A new start may help.
      _waiting.remove(id);
      _started = null;
      _controller = null;
      _held = null;
      throw const ReaderBroken();
    }
  }

  @override
  void close() {
    _held = null;
    // Nothing of a statement stays in memory.
    _controller?.loadHtmlString('<!DOCTYPE html>').ignore();
    _started = null;
    _controller = null;
  }
}
