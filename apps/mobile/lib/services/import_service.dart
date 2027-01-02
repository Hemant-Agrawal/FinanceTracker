import 'dart:convert';

import 'package:richebutler/api/api.dart';
import 'package:richebutler/services/statement_target.dart';
import 'package:richebutler/widgets/investment_place.dart';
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

  Future<ReadResult> readText(StatementTarget into, String text) =>
      _api.read(() => _api.imports.readPart(ReadPartInput(accountId: into.id, newAccount: into.made, text: text)));

  Future<ReadResult> readPicture(StatementTarget into, String picture) => _api.read(
    () => _api.imports.readPart(ReadPartInput(accountId: into.id, newAccount: into.made, picture: picture)),
  );

  Future<List<ImportBatch>> past() => _api.read(_api.imports.listImports);

  /// Without a [mapping], the server finds out by itself what each column holds.
  Future<ImportPreview> preview(StatementTarget into, String text, StatementMapping? mapping) => _api.read(
    () => _api.imports.previewImport(
      PreviewInput(accountId: into.id, newAccount: into.made, text: text, mapping: mapping),
    ),
  );

  Future<ImportResult> run(ImportInput input) => _api.read(() => _api.imports.runImport(input));

  Future<void> undo(String id) => _api.call(() => _api.imports.undoImport(id));

  /// A file of Wallet by BudgetBakers, as CSV.
  Future<WalletFile> readWallet(String spaceId, String text) =>
      _api.read(() => _api.imports.readWallet(WalletFileInput(spaceId: spaceId, text: text)));

  Future<WalletCheck> checkWallet(WalletChoicesInput choices) => _api.read(() => _api.imports.checkWallet(choices));

  /// [anyway] are lines that look like something that is there already.
  Future<ImportResult> importWallet(WalletChoicesInput choices, String fileName, List<int> anyway) => _api.read(
    () => _api.imports.importWallet(
      WalletInput(
        spaceId: choices.spaceId,
        text: choices.text,
        accounts: choices.accounts,
        categories: choices.categories,
        fileName: fileName,
        addAnyway: anyway,
      ),
    ),
  );

  /// Files of funds and stocks, newest first.
  Future<List<PastHoldingImport>> pastHoldings() async {
    final both = await Future.wait([_api.read(_api.imports.listCasImports), _api.read(_api.imports.listTradeImports)]);
    return both.expand((list) => list).toList()..sort((a, b) => b.createdAt.compareTo(a.createdAt));
  }

  Future<void> undoHoldings(String id) => _api.call(() => _api.imports.undoHoldingImport(id));

  Future<CasPreview> previewCas(Account place, List<String> rows) => _api.read(
    () => _api.imports.previewCas(CasInput(accountId: place.placeId, newAccount: place.newPlace, rows: rows)),
  );

  Future<CasResult> importCas(Account place, List<String> rows, List<int> indexes) => _api.read(
    () => _api.imports.importCas(
      CasImportInput(accountId: place.placeId, newAccount: place.newPlace, rows: rows, indexes: indexes),
    ),
  );

  Future<DematStatement> readDemat(List<String> rows) =>
      _api.read(() => _api.imports.readDemat(DematRowsInput(rows: rows)));

  Future<DematPreview> previewDemat(DematInput part) => _api.read(() => _api.imports.previewDemat(part));

  Future<DematResult> importDemat(DematInput part) => _api.read(() => _api.imports.importDemat(part));

  Future<TradePreview> previewTrades(TradesInput file) => _api.read(() => _api.imports.previewTrades(file));

  Future<TradesResult> importTrades(TradesImportInput file) => _api.read(() => _api.imports.importTrades(file));

  /// From this person's own history and rules, and well-known shops.
  Future<String?> suggestCategory(String spaceId, CategoryKind kind, String text) async =>
      (await _api.read(() => _api.imports.suggestCategory(SuggestInput(spaceId: spaceId, kind: kind, text: text))))
          .category;
}
