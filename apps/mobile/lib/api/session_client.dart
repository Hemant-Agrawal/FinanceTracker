import 'dart:async';
import 'dart:convert';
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
  Future<http.StreamedResponse> send(http.BaseRequest request) async {
    // The session must never reach another computer.
    if (request is! http.Request || request.url.origin != route.main.origin) {
      throw const RequestFailure(FailureKind.notUnderstood);
    }
    if (request.body.isNotEmpty) request.body = _withoutEmpty(request.body);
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
      response = await inner.send(request).then(http.Response.fromStream).timeout(timeout);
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

  /// The generated code sends every field that was left out as null or as an empty list. For the server that is not the
  /// same: it refuses null, and an empty list would take away what is there.
  static String _withoutEmpty(String body) {
    final json = jsonDecode(body);
    if (json is! Map<String, Object?>) return body;
    json.removeWhere((_, value) => value == null || (value is List && value.isEmpty));
    return jsonEncode(json);
  }

  @override
  void close() => inner.close();
}
