import 'dart:typed_data';

import 'package:http/http.dart' show MultipartFile;
import 'package:richebutler/api/api.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler_api/api.dart';

/// Photos and PDFs of transactions, the originals of statements, and the passwords that open those.
class FilesService {
  const FilesService(this._api);

  final Api _api;

  // Only the bytes are sent. The server finds out by itself what they are.
  static MultipartFile _body(Uint8List bytes) => MultipartFile.fromBytes('file', bytes);

  Future<List<Attachment>> ofTransaction(String id) => _api.read(() => _api.files.listFiles(id));

  Future<void> add(String transactionId, PhoneFile file) =>
      _api.call(() => _api.files.addFile(transactionId, file.name, _body(file.bytes)));

  Future<Uint8List> read(String id) => _api.bytes(() => _api.files.readFileWithHttpInfo(id));

  Future<void> remove(String id) => _api.call(() => _api.files.removeFile(id));

  /// Of one account, or all of them.
  Future<List<StatementFile>> statements({String? accountId}) =>
      _api.read(() => _api.files.listStatements(account: accountId));

  Future<Uint8List> readStatement(String id) => _api.bytes(() => _api.files.readStatementWithHttpInfo(id));

  /// Keeps the original of an import, also of funds or stocks ([holdings]), or of an account when everything in it was there already.
  Future<void> keepStatement(PhoneFile file, {String? import, String? holdings, String? accountId}) => _api.call(
    () =>
        _api.files.keepStatement(file.name, _body(file.bytes), import_: import, holdings: holdings, account: accountId),
  );

  Future<void> removeStatement(String id) => _api.call(() => _api.files.removeStatement(id));

  /// The one a transaction came from.
  Future<NamedStatement?> statementOf(String transactionId) async =>
      (await _api.read(() => _api.files.getStatementOf(transactionId))).statement;

  Future<List<FilePassword>> passwords() => _api.read(_api.files.listFilePasswords);

  Future<List<OpenedPassword>> openPasswords() => _api.read(_api.files.openFilePasswords);

  Future<void> savePassword(FilePasswordInput password) => _api.call(() => _api.files.saveFilePassword(password));

  Future<void> removePassword(String id) => _api.call(() => _api.files.removeFilePassword(id));
}
