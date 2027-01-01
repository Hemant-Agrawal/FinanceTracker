import 'dart:io';

import 'package:richebutler/api/api.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler_api/api.dart';

/// Someone's own Gmail, and the investment statements the server found in it.
class MailService {
  const MailService(this._api);

  final Api _api;

  /// Empty when none was connected.
  Future<GmailConnection?> connection() async => (await _api.read(_api.mail.getGmail)).connection;

  /// Answers the page where Google asks for a yes.
  Future<Uri> start({required String clientId, required String clientSecret}) async => Uri.parse(
    (await _api.read(() => _api.mail.startGmail(GmailInput(clientId: clientId, clientSecret: clientSecret)))).url,
  );

  /// [address] is the page Google sent the person to after the yes.
  Future<void> finish(String address) => _api.call(() => _api.mail.finishGmail(GmailAnswerInput(address: address)));

  Future<void> sync() => _api.call(_api.mail.syncGmail);

  Future<void> disconnect() => _api.call(_api.mail.removeGmail);

  Future<List<MailedStatement>> statements() => _api.read(_api.mail.listMailedStatements);

  Future<PhoneFile> file(String id) async =>
      PhoneFile('CAS.pdf', await _api.bytes(() => _api.mail.fetchMailedStatementWithHttpInfo(id)));

  /// The server imports it when it fits what is there, and otherwise holds it.
  Future<StatementReading> read(String id, List<String> rows) =>
      _api.read(() => _api.mail.readMailedStatement(id, DematRowsInput(rows: rows)));

  Future<void> close(String id, {required bool isImported}) =>
      _api.call(() => _api.mail.closeMailedStatement(id, CloseStatementInput(imported: isImported)));
}

/// Waits on this phone for the page Google opens after the yes. That page is at an address of the phone itself, so the
/// browser brings the answer straight back. A phone may put the app to sleep meanwhile. Then the address is pasted.
class GoogleAnswer {
  GoogleAnswer._(this._server);

  final HttpServer _server;

  /// Empty when something else has the place.
  static Future<GoogleAnswer?> wait(
    Uri page, {
    required String thanks,
    required void Function(String address) onAnswer,
  }) async {
    final back = Uri.tryParse(page.queryParameters['redirect_uri'] ?? '');
    final state = page.queryParameters['state'];
    if (back == null || back.host != '127.0.0.1' || state == null) return null;
    final HttpServer server;
    try {
      server = await HttpServer.bind(InternetAddress.loopbackIPv4, back.port);
    } on SocketException {
      return null;
    }
    server.listen((request) async {
      final isAnswer = request.uri.queryParameters['state'] == state;
      request.response
        ..statusCode = isAnswer ? HttpStatus.ok : HttpStatus.notFound
        ..headers.contentType = ContentType.text
        ..write(isAnswer ? thanks : '');
      await request.response.close();
      if (isAnswer) onAnswer('${back.replace(query: request.uri.query)}');
    });
    return GoogleAnswer._(server);
  }

  Future<void> close() => _server.close(force: true);
}
