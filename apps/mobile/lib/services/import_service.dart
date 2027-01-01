import 'dart:convert';

import 'package:richebutler/api/api.dart';
import 'package:richebutler_api/api.dart';

/// Statements that were read on the phone, and what the server makes of their rows.
class ImportService {
  const ImportService(this._api);

  final Api _api;

  /// What the server can read by itself or with AI.
  Future<Readers> readers() => _api.read(_api.imports.getFileReader);

  /// The words in a picture, just as the server found them. The reader on the phone makes lines of them.
  Future<Object?> scan(String picture) async {
    final page = await _api.bytes(() => _api.imports.scanPictureWithHttpInfo(PictureInput(picture: picture)));
    return jsonDecode(utf8.decode(page));
  }

  Future<ReadResult> readText(String accountId, String text) =>
      _api.read(() => _api.imports.readPart(ReadPartInput(accountId: accountId, text: text)));

  Future<ReadResult> readPicture(String accountId, String picture) =>
      _api.read(() => _api.imports.readPart(ReadPartInput(accountId: accountId, picture: picture)));

  Future<List<ImportBatch>> past() => _api.read(_api.imports.listImports);

  /// Without a [mapping], the server finds out by itself what each column holds.
  Future<ImportPreview> preview(String accountId, String text, StatementMapping? mapping) =>
      _api.read(() => _api.imports.previewImport(PreviewInput(accountId: accountId, text: text, mapping: mapping)));

  Future<ImportResult> run(ImportInput input) => _api.read(() => _api.imports.runImport(input));

  Future<void> undo(String id) => _api.call(() => _api.imports.undoImport(id));

  /// From this person's own history and rules, and well-known shops.
  Future<String?> suggestCategory(String spaceId, CategoryKind kind, String text) async =>
      (await _api.read(() => _api.imports.suggestCategory(SuggestInput(spaceId: spaceId, kind: kind, text: text))))
          .category;
}
