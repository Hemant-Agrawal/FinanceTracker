import 'dart:async';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:richebutler/api/cookie_jar.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/api/server_route.dart';

/// Carries the session cookie and the Origin for the generated client, which knows neither.
class SessionClient extends http.BaseClient {
  SessionClient({
    required this.route,
    required this.cookies,
    required this.inner,
    required this.onCookies,
    this.timeout = const Duration(seconds: 20),
  });

  final ServerRoute route;
  final CookieJar cookies;
  final http.Client inner;
  final Duration timeout;

  /// Called with everything that is left after the server changed a cookie.
  final Future<void> Function(Map<String, String> cookies) onCookies;

  @override
  Future<http.StreamedResponse> send(http.BaseRequest original) async {
    // The session must never reach another computer.
    if (original.url.origin != route.main.origin) throw const RequestFailure(FailureKind.notUnderstood);
    final request = switch (original) {
      http.Request() => original,
      // A file. It is small enough to hold, and then it can be sent like everything else.
      _ =>
        http.Request(original.method, original.url)
          ..headers.addAll(original.headers)
          ..bodyBytes = await original.finalize().toBytes(),
    };
    final way = await route.pick();
    try {
      return await _sendBy(way, request);
    } on RequestFailure catch (failure) {
      if (failure.kind != FailureKind.unreachable) rethrow;
      // The phone may have left the home network, or come back to it.
      route.recheck();
      // A change may have arrived before the connection broke, so only the person can send it again.
      if (request.method != 'GET' && request.method != 'HEAD') rethrow;
      final other = await route.pick();
      if (other == way) rethrow;
      return _sendBy(other, request);
    }
  }

  /// Bytes in a second on a bad connection.
  static const _slowest = 30 * 1024;

  /// Files take longer, in both directions.
  Duration _patience(int? bytes) => timeout + Duration(seconds: (bytes ?? 0) ~/ _slowest);

  /// Finding text in a picture and asking an AI model take a small computer minutes. The server gives up after this.
  static const _slow = {'/api/imports/scan', '/api/imports/read'};
  static const _longest = Duration(minutes: 5);

  Future<http.StreamedResponse> _sendBy(Way way, http.Request original) async {
    final to = way.address.uri;
    final url = original.url.replace(scheme: to.scheme, host: to.host, port: to.port);
    final request = http.Request(original.method, url)
      ..headers.addAll(original.headers)
      ..bodyBytes = original.bodyBytes;
    // Another address would get the cookies and passwords too, so it is only reported.
    request.followRedirects = false;
    request.headers['user-agent'] = 'RicheButler app (${Platform.isIOS ? 'iPhone' : 'Android'})';
    // The server refuses a change that does not come from its own address.
    if (request.method != 'GET' && request.method != 'HEAD') request.headers['origin'] = way.origin;
    final cookie = cookies.header;
    if (cookie != null) request.headers['cookie'] = cookie;

    final http.Response response;
    try {
      final patience = _slow.contains(url.path) ? _longest : _patience(original.bodyBytes.length);
      final started = await inner.send(request).timeout(patience);
      response = await http.Response.fromStream(started).timeout(_patience(started.contentLength));
    } on HandshakeException catch (error) {
      final isUntrusted = '$error'.contains('CERTIFICATE_VERIFY_FAILED');
      throw RequestFailure(isUntrusted ? FailureKind.certificate : FailureKind.unreachable);
    } on IOException {
      throw const RequestFailure(FailureKind.unreachable);
    } on TimeoutException {
      throw const RequestFailure(FailureKind.unreachable);
    } on http.ClientException {
      throw const RequestFailure(FailureKind.unreachable);
    }

    final set = response.headersSplitValues['set-cookie'];
    if (set != null && cookies.take(set)) await onCookies(cookies.all);

    if (response.isRedirect || (response.statusCode >= 300 && response.statusCode < 400)) {
      final target = Uri.tryParse(response.headers['location'] ?? '');
      throw RequestFailure(
        FailureKind.notUnderstood,
        status: response.statusCode,
        movedTo: target == null ? null : request.url.resolveUri(target),
      );
    }
    return http.StreamedResponse(
      Stream.value(response.bodyBytes),
      response.statusCode,
      contentLength: response.contentLength,
      request: request,
      headers: response.headers,
      reasonPhrase: response.reasonPhrase,
    );
  }

  @override
  void close() => inner.close();
}
