import 'package:flutter/foundation.dart' show immutable;
import 'package:richebutler/services/file_reader.dart';
import 'package:richebutler/services/files_service.dart';
import 'package:richebutler/services/import_service.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/services/statement_target.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart' show Account, AiReader, AssetKind, ReadResult, Readers;

/// What a file looks like, before someone says which account it is for.
@immutable
class Recognised {
  const Recognised({
    required this.kind,
    required this.isCard,
    required this.bank,
    required this.endings,
    required this.password,
    required this.label,
    required this.accountId,
  });

  factory Recognised.of(Map<String, Object?> found) => Recognised(
    kind: '${found['kind']}',
    isCard: found['isCard'] as bool?,
    bank: found['bank'] as String?,
    endings: List<String>.from(found['endings']! as List),
    password: '${found['password']}',
    label: '${found['label']}',
    accountId: found['accountId'] as String?,
  );

  /// `money` for a bank or card, or a kind of investment.
  final String kind;
  final bool? isCard;
  final String? bank;
  final List<String> endings;

  /// The one that opened it.
  final String password;

  /// What a saved password for such files is called.
  final String label;

  /// The account it is for, when that is certain enough.
  final String? accountId;
}

/// How a statement was read, because that decides how much to trust it.
enum ReadBy { app, scan, ai }

/// The rows of a statement as CSV, which is what the server reads.
@immutable
class OpenedStatement {
  const OpenedStatement({
    required this.text,
    required this.doubts,
    this.by = ReadBy.app,
    this.hasBalance = true,
    this.leftOut = 0,
  });

  final String text;

  /// Days on which the amounts and the printed balance do not fit.
  final List<String> doubts;
  final ReadBy by;
  final bool hasBalance;

  /// Lines AI could make no sense of.
  final int leftOut;
}

/// The kinds of files about investments, by the names the reader gives them.
const holdingFiles = {'cas', 'demat'};
const passbooks = {'epf': AssetKind.epf, 'nps': AssetKind.nps};

/// What a provident fund or pension statement says it is worth.
@immutable
class PassbookValue {
  const PassbookValue({required this.day, required this.value, required this.invested});

  final Day day;
  final int value;

  /// Everything put in so far, when the statement says so.
  final int? invested;
}

/// What was found on a receipt. Only what is sure.
@immutable
class Receipt {
  const Receipt({required this.amount, required this.date, required this.shop});

  factory Receipt.of(Map<String, Object?> found) => Receipt(
    amount: found['amount'] as String?,
    date: found['date'] == null ? null : Day('${found['date']}'),
    shop: found['shop'] as String?,
  );

  /// In rupees as it is typed, such as 1234.50.
  final String? amount;
  final Day? date;
  final String? shop;
}

/// What would go to an AI model: the text of a file, or pictures of it as base64.
@immutable
class AiContent {
  const AiContent({this.text, this.pictures = const []});

  final String? text;
  final List<String> pictures;
}

/// Called before each page, with how many are done and how many there are.
typedef Progress = void Function(int done, int all);

/// Opens statements and receipts: the file is read on the phone, and text in pictures is found by the server.
class StatementOpener {
  const StatementOpener(this._reader, this._imports, this._files);

  final FileReader _reader;
  final ImportService _imports;
  final FilesService _files;

  /// The total of a long receipt is on its last page.
  static const _receiptPages = 3;

  /// Looks at what a file is. Tries the password that was typed, or without one those that are saved.
  Future<Recognised> recognise(PhoneFile file, {required List<Account> accounts, String typed = ''}) async {
    Future<Recognised> trying(List<String> passwords) async {
      final found = await _reader.run('recognise', {
        'passwords': passwords,
        'accounts': [
          for (final account in accounts)
            {'id': account.id, 'name': account.name, 'kind': account.kind, 'endings': account.endings},
        ],
      }, file: file);
      return Recognised.of(found! as Map<String, Object?>);
    }

    try {
      return await trying([typed]);
    } on ReaderFailure catch (failure) {
      if (typed.isNotEmpty || failure.trouble != ReaderTrouble.password) rethrow;
      final List<String> saved;
      try {
        saved = [for (final one in await _files.openPasswords()) one.password];
      } on Exception {
        // Without them, for example without a connection, the person is asked.
        throw failure;
      }
      if (saved.isEmpty) rethrow;
      return trying(saved);
    }
  }

  /// Reads the rows. A picture, and a PDF that only holds pictures, goes through the text recognition of the server.
  Future<OpenedStatement> open(
    PhoneFile file, {
    required String password,
    required bool isCard,
    required bool canScan,
    Progress? onPage,
  }) async {
    if (!file.isPicture) {
      try {
        final read = await _reader.run('open', {'password': password, 'isCard': isCard}, file: file);
        return _opened(read);
      } on ReaderFailure catch (failure) {
        if (failure.trouble != ReaderTrouble.noTransactions || !canScan) rethrow;
        // One with text would not get better.
        if ((await contentOf(file, password)).text != null) rethrow;
      }
    }
    final pages = await _scan((await contentOf(file, password)).pictures, onPage);
    final read = await _reader.run('scan', {'pages': pages, 'isCard': isCard, 'today': Day.today()});
    return _opened(read, by: ReadBy.scan);
  }

  static OpenedStatement _opened(Object? read, {ReadBy by = ReadBy.app}) {
    final found = read! as Map<String, Object?>;
    return OpenedStatement(
      text: '${found['text']}',
      doubts: List<String>.from(found['doubts']! as List),
      by: by,
      hasBalance: found['hasBalance'] as bool? ?? true,
    );
  }

  Future<List<Object?>> _scan(List<String> pictures, Progress? onPage) async {
    final pages = <Object?>[];
    for (final picture in pictures) {
      onPage?.call(pages.length, pictures.length);
      pages.add(await _imports.scan(picture));
    }
    return pages;
  }

  Future<AiContent> contentOf(PhoneFile file, String password, {bool asPictures = false}) async {
    final found =
        (await _reader.run('content', {'password': password, 'asPictures': asPictures}, file: file))!
            as Map<String, Object?>;
    return AiContent(text: found['text'] as String?, pictures: List<String>.from(found['pictures']! as List));
  }

  /// The lines of a CAS, without what is personal. [kind] is one of [holdingFiles].
  Future<List<String>> holdingRows(PhoneFile file, {required String password, required String kind}) async =>
      List<String>.from((await _reader.run('holdings', {'password': password, 'kind': kind}, file: file))! as List);

  Future<PassbookValue> passbook(PhoneFile file, {required String password, required AssetKind kind}) async {
    final read = await _reader.run('passbook', {'password': password, 'kind': '$kind'}, file: file);
    final found = read! as Map<String, Object?>;
    return PassbookValue(
      day: Day('${found['day']}'),
      value: found['value']! as int,
      invested: found['invested'] as int?,
    );
  }

  /// A table of another app or a broker as CSV.
  Future<String> table(PhoneFile file) async => '${await _reader.run('trades', {}, file: file)}';

  Future<Receipt> receipt(PhoneFile file) async {
    final pictures = (await contentOf(file, '', asPictures: true)).pictures;
    final last = pictures.length > _receiptPages ? pictures.sublist(pictures.length - _receiptPages) : pictures;
    final pages = await _scan(last, null);
    final read = await _reader.run('receipt', {'pages': pages, 'today': Day.today()});
    return Receipt.of(read! as Map<String, Object?>);
  }
}

/// Sends a file to an AI model in parts. Parts that were read already are not sent again after a failure.
class AiReading {
  AiReading(this._reader, this._imports, {required this.into, required this.model});

  final FileReader _reader;
  final ImportService _imports;
  final StatementTarget into;
  final AiReader model;
  final _finished = <String, ReadResult>{};
  bool _isStopped = false;

  void stop() => _isStopped = true;

  /// Empty when there is nothing to read, or nothing was found.
  Future<OpenedStatement?> read(AiContent content, Progress onPart) async {
    final parts = content.pictures.isNotEmpty
        ? content.pictures
        : List<String>.from((await _reader.run('parts', {'text': content.text ?? ''}))! as List);
    var next = 0;
    var done = 0;
    onPart(done, parts.length);
    Future<void> work() async {
      while (next < parts.length && !_isStopped) {
        final part = parts[next++];
        _finished[part] ??= await (content.pictures.isNotEmpty ? _imports.readPicture : _imports.readText)(into, part);
        if (!_isStopped) onPart(++done, parts.length);
      }
    }

    // A computer at home reads one part at a time.
    await Future.wait([for (var i = 0; i < (model.isLocal ? 1 : 3); i++) work()], eagerError: true);
    final results = [for (final part in parts) ?_finished[part]];
    final rows = [for (final result in results) ...result.rows];
    if (rows.isEmpty) return null;
    final text = await _reader.run('table', {'rows': rows});
    return OpenedStatement(
      text: '$text',
      doubts: {for (final result in results) ...result.doubts}.toList()..sort(),
      by: ReadBy.ai,
      leftOut: results.fold(0, (sum, result) => sum + result.leftOut),
    );
  }
}

extension CanRead on Readers {
  bool get canReadPictures => canScan || reader != null;
}
