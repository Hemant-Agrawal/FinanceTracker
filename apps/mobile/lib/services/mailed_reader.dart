import 'package:richebutler/services/file_reader.dart';
import 'package:richebutler/services/files_service.dart';
import 'package:richebutler/services/mail_service.dart';
import 'package:richebutler/services/statement_opener.dart';
import 'package:richebutler_api/api.dart';

/// Reads new investment statements from the mail with the passwords that were saved, as the browser does in
/// mailed-statements.ts. The server decides whether one fits what is here, and holds it otherwise.
class MailedReader {
  MailedReader();

  /// Each is tried once with the same passwords, so one that cannot be read is not fetched again and again.
  final _tried = <String>{};

  static String _attempt(MailedStatement item, List<FilePassword> passwords) =>
      [item.id, for (final one in passwords) '${one.id}${one.savedAt}'].join(' ');

  List<MailedStatement> next(List<MailedStatement> found, List<FilePassword> passwords) => [
    if (passwords.any((one) => one.hasPassword))
      for (final item in found)
        if (item.status == MailedStatus.found && !_tried.contains(_attempt(item, passwords))) item,
  ];

  /// Whether the server took a look at any of them.
  Future<bool> read(
    List<MailedStatement> found,
    List<FilePassword> passwords, {
    required MailService mail,
    required FilesService files,
    required StatementOpener opener,
  }) async {
    var isAnyRead = false;
    for (final item in next(found, passwords)) {
      _tried.add(_attempt(item, passwords));
      try {
        final file = await mail.file(item.id);
        final seen = await opener.recognise(file, accounts: const []);
        if (!holdingFiles.contains(seen.kind)) continue;
        final rows = await opener.holdingRows(file, password: seen.password, kind: seen.kind);
        if (rows.isEmpty) continue;
        final StatementReading(:imports) = await mail.read(item.id, rows);
        isAnyRead = true;
        for (final id in imports) {
          await files.keepStatement(file, holdings: id);
        }
      } on ReaderBroken {
        return isAnyRead;
      } on Exception {
        // Without a password that fits, it stays under To check, where it is asked for.
        continue;
      }
    }
    return isAnyRead;
  }
}
