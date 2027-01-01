import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/ai_reading_page.dart';
import 'package:richebutler/pages/entry_page.dart';
import 'package:richebutler/pages/import_review_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/files_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/file_reader.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/services/statement_opener.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/import_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show Account, AccountKind, FilePasswordInput, ImportBatch, ImportResult;

/// A file that was opened, and the account it is for.
typedef _Picked = ({PhoneFile file, String password, Account account});

/// Brings in the statement of a bank or card: choose the file, check its rows, import them.
class ImportPage extends ConsumerStatefulWidget {
  const ImportPage({super.key});

  @override
  ConsumerState<ImportPage> createState() => _ImportPageState();
}

class _ImportPageState extends ConsumerState<ImportPage> with Sending {
  /// Empty to find it from the file.
  String? _accountId;
  (int, int)? _page;
  ({ImportResult result, PhoneFile file})? _done;

  /// A receipt that was chosen where a statement belongs.
  ({Receipt receipt, PhoneFile file})? _receipt;

  /// A file the app could not read by itself. AI may.
  _Picked? _unread;

  StatementOpener get _opener => ref.read(statementOpenerProvider(Texts.of(context).localeName));
  List<Account> get _editable => [
    for (final account in ref.read(accountsProvider).value ?? const <Account>[])
      if (account.canEdit) account,
  ];

  Future<void> _choose(Future<PhoneFile?> Function() choose) => send(() async {
    setState(() {
      _done = null;
      _receipt = null;
      _unread = null;
    });
    final file = await choose();
    if (file == null || !mounted) return;
    final editable = _editable;
    await _open(
      file,
      editable.length == 1 ? editable.first : editable.where((account) => account.id == _accountId).firstOrNull,
    );
  });

  Future<void> _open(PhoneFile file, Account? into, {String password = ''}) async {
    final texts = Texts.of(context);
    final readers = await ref.read(readersProvider.future);
    if (!mounted) return;
    Recognised? found;
    if (file.isPicture) {
      if (!readers.canReadPictures) throw FormProblem(texts.noPictures);
    } else {
      found = await _recognise(file, password);
      if (found == null || !mounted) return;
      _refuseOthers(texts, found.kind);
    }
    final account =
        into ??
        _editable.where((account) => account.id == found?.accountId).firstOrNull ??
        await openForm<Account>(context, _AskAccountPage(file: file, accounts: _editable, found: found));
    if (account == null || !mounted) return;
    final picked = (file: file, password: found?.password ?? '', account: account);
    if (file.isPicture && !readers.canScan) return _readByAi(picked);
    final OpenedStatement statement;
    try {
      statement = await _opener.open(
        file,
        password: picked.password,
        isCard: account.kind == AccountKind.card,
        canScan: readers.canScan,
        onPage: (done, all) {
          if (mounted) setState(() => _page = (done, all));
        },
      );
    } on ReaderFailure catch (failure) {
      if (!mounted) return;
      if (failure.receipt case final receipt?) {
        _receipt = (receipt: Receipt.of(receipt), file: file);
      } else if (file.isPicture || file.name.toLowerCase().endsWith('.pdf')) {
        _unread = picked;
      }
      rethrow;
    } finally {
      _page = null;
    }
    if (mounted) await _review(picked, statement);
  }

  /// Says what it is, after the password if it needs one. Empty when they gave up.
  Future<Recognised?> _recognise(PhoneFile file, String password) async {
    final accounts = _editable;
    String? problem;
    var typed = password;
    var isRemembered = false;
    while (true) {
      try {
        final found = await _opener.recognise(file, accounts: accounts, typed: typed);
        if (isRemembered && mounted) {
          final input = FilePasswordInput(label: found.label, password: found.password, hint: null);
          await ref.read(changesProvider).files((service) => service.savePassword(input));
        }
        return found;
      } on ReaderFailure catch (failure) {
        if (failure.trouble != ReaderTrouble.password) rethrow;
        // Asking for it the first time is no mistake.
        if (typed.isNotEmpty) problem = failure.message;
      }
      if (!mounted) return null;
      final given = await openForm<TypedPassword>(context, FilePasswordForm(name: file.name, problem: problem));
      if (given == null || !mounted) return null;
      typed = given.password;
      isRemembered = given.isRemembered;
    }
  }

  void _refuseOthers(Texts texts, String kind) {
    if (kind == 'money') return;
    if (kind == 'upstoxFunds') throw FormProblem(texts.upstoxFunds);
    if (kind == 'upstoxDemat') throw FormProblem(texts.upstoxDemat);
    throw FormProblem(texts.filesInBrowser(ref.read(signedInProvider).address.origin));
  }

  Future<void> _readByAi(_Picked picked) async {
    final model = ref.read(readersProvider).value?.reader;
    if (model == null) return;
    final statement = await openForm<OpenedStatement>(
      context,
      AiReadingPage(file: picked.file, password: picked.password, account: picked.account, model: model),
    );
    if (statement != null && mounted) await _review(picked, statement);
  }

  Future<void> _review(_Picked picked, OpenedStatement statement) async {
    final end = await openForm<ReviewEnd>(
      context,
      ImportReviewPage(
        file: picked.file,
        statement: statement,
        account: picked.account,
        accounts: _editable,
        hasAi: ref.read(readersProvider).value?.reader != null,
      ),
    );
    if (!mounted) return;
    switch (end) {
      case Imported(:final result):
        setState(() => _done = (result: result, file: picked.file));
      case ReadByAi():
        await _readByAi(picked);
      case OtherAccount():
        final account = await openForm<Account>(context, _AskAccountPage(file: picked.file, accounts: _editable));
        if (account != null && mounted) await _open(picked.file, account, password: picked.password);
      case null:
        return;
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final accounts = ref.watch(accountsProvider);
    final readers = ref.watch(readersProvider);
    // Stays while this page is open, with the file in it.
    ref.watch(statementOpenerProvider(texts.localeName));
    final editable = _editable;
    final canScan = readers.value?.canScan ?? false;
    final phone = ref.read(phoneFilesProvider);
    return SectionPage(
      title: texts.importStatement,
      subtitle: [texts.importText, texts.originalIsKept, if (canScan) texts.scanByServer].join(' '),
      onRefresh: () => Future.wait([
        ref.refresh(accountsProvider.future),
        ref.refresh(readersProvider.future),
        ref.refresh(pastImportsProvider.future),
      ]),
      children: [
        if (_done case (:final result, :final file))
          _Done(result, file, onUndone: () => setState(() => _done = null), key: ValueKey(result.batchId)),
        if (accounts.hasError && !accounts.hasValue)
          Problem(text: failureText(texts, accounts.error!), onRetry: () => ref.invalidate(accountsProvider))
        else if (!accounts.hasValue)
          const Skeleton(height: 200)
        else if (editable.isEmpty)
          Panel(
            child: Message(icon: LucideIcons.fileUp, title: texts.addAccountFirst, text: texts.statementNeedsAccount),
          )
        else ...[
          if (editable.length > 1)
            OptionTile<String?>(
              icon: const IconTile(icon: LucideIcons.landmark, tint: 0),
              label: texts.account,
              chosen: editable.any((account) => account.id == _accountId) ? _accountId : null,
              options: [(null, texts.findFromFile), for (final account in editable) (account.id, account.name)],
              onChosen: (id) => setState(() => _accountId = id),
            ),
          Panel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 8,
              children: [
                FilledButton.icon(
                  onPressed: isBusy ? null : () => _choose(phone.chooseStatement),
                  icon: const Icon(LucideIcons.fileUp, size: 16),
                  label: Text(isBusy ? texts.reading : texts.chooseFile),
                ),
                if (readers.value?.canReadPictures ?? false)
                  OutlinedButton.icon(
                    onPressed: isBusy ? null : () => _choose(phone.takePhoto),
                    icon: const Icon(LucideIcons.camera, size: 16),
                    label: Text(texts.takePhoto),
                  ),
                if (_page case (final done, final all))
                  Semantics(
                    liveRegion: true,
                    child: Text(
                      all == 1 ? texts.findingText : texts.findingTextOn('${done + 1}', '$all'),
                      style: context.styles.titleSmall,
                    ),
                  ),
                FailureLine(failure),
                if (_receipt case (:final receipt, :final file) when !isBusy)
                  OutlinedButton.icon(
                    onPressed: () => showAdd(context, receipt: receipt, receiptFile: file),
                    icon: const Icon(LucideIcons.receiptText, size: 16),
                    label: Text(texts.addAsExpense),
                  ),
                if (_unread case final picked? when !isBusy && readers.value?.reader != null)
                  OutlinedButton.icon(
                    onPressed: () => send(() => _readByAi(picked)),
                    icon: const Icon(LucideIcons.sparkles, size: 16),
                    label: Text(texts.readWithAi),
                  ),
                Text(texts.csvIsBetter, style: context.styles.bodySmall),
              ],
            ),
          ),
        ],
        const _Past(),
      ],
    );
  }
}

/// Asks which account a file is for, with what it looks like.
class _AskAccountPage extends StatefulWidget {
  const _AskAccountPage({required this.file, required this.accounts, this.found});

  final PhoneFile file;
  final List<Account> accounts;

  /// Empty when they want another account than the one that was found.
  final Recognised? found;

  @override
  State<_AskAccountPage> createState() => _AskAccountPageState();
}

class _AskAccountPageState extends State<_AskAccountPage> {
  Account? _account;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final found = widget.found;
    final what = found?.bank == null ? null : [found!.bank, ...found.endings.take(1)].join(' ');
    return FormPage(
      title: texts.whichAccountFor,
      action: texts.continueAction,
      onSave: _account == null ? null : () => Navigator.of(context).pop(_account),
      children: [
        Text(
          what == null
              ? widget.file.name
              : '${widget.file.name}: ${(found!.isCard ?? false) ? texts.looksLikeCard(what) : texts.looksLike(what)}',
          style: context.styles.titleSmall,
        ),
        AccountTile(
          label: texts.account,
          empty: texts.chooseTheAccount,
          account: _account,
          accounts: widget.accounts,
          onChosen: (id) => setState(() => _account = widget.accounts.firstWhere((account) => account.id == id)),
        ),
        Text(texts.findNextTime, style: context.styles.bodySmall),
      ],
    );
  }
}

/// What came of an import, with the way back.
class _Done extends ConsumerStatefulWidget {
  const _Done(this.result, this.file, {required this.onUndone, super.key});

  final ImportResult result;
  final PhoneFile file;
  final VoidCallback onUndone;

  @override
  ConsumerState<_Done> createState() => _DoneState();
}

class _DoneState extends ConsumerState<_Done> with Sending {
  Future<void> _undo() async {
    final isUndone = await send(
      () => ref.read(changesProvider).imports((service) => service.undo(widget.result.batchId)),
    );
    if (isUndone) widget.onUndone();
  }

  void _seeTransactions() {
    ref.read(homeTabProvider.notifier).open(HomeTab.transactions);
    Navigator.of(context).popUntil((route) => route.isFirst);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final ImportResult(:added, :linked, :batchId) = widget.result;
    return Notice(
      isGood: true,
      [
        '${texts.addedRows(rowsText(texts, added))}.',
        if (linked > 0) texts.rowsMatched(rowsText(texts, linked)) else texts.undoBelow,
      ].join(' '),
      action: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 8,
            children: [
              TextButton(onPressed: isBusy ? null : _seeTransactions, child: Text(texts.seeTransactions)),
              TextButton(onPressed: isBusy ? null : _undo, child: Text(texts.undoImport)),
            ],
          ),
          FailureLine(failure),
          KeepFile(widget.file, import: batchId),
        ],
      ),
    );
  }
}

class _Past extends ConsumerWidget {
  const _Past();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final past = ref.watch(pastImportsProvider);
    if (past.hasError && !past.hasValue) {
      return Problem(text: failureText(texts, past.error!), onRetry: () => ref.invalidate(pastImportsProvider));
    }
    final list = past.value ?? const <ImportBatch>[];
    if (list.isEmpty) return const SizedBox.shrink();
    return Section(
      title: texts.pastImports,
      children: [for (final item in list) _PastImport(item, key: ValueKey(item.id))],
    );
  }
}

class _PastImport extends ConsumerStatefulWidget {
  const _PastImport(this.item, {super.key});

  final ImportBatch item;

  @override
  ConsumerState<_PastImport> createState() => _PastImportState();
}

class _PastImportState extends ConsumerState<_PastImport> with Sending {
  Future<void> _undo(Texts texts) async {
    final item = widget.item;
    final isSure = await confirm(
      context,
      title: texts.removeImportAsk(rowsText(texts, item.added), item.fileName),
      action: texts.undoImport,
    );
    if (isSure && mounted) await send(() => ref.read(changesProvider).imports((service) => service.undo(item.id)));
  }

  void _open(String id) => send(() async {
    final bytes = await ref.read(filesServiceProvider).readStatement(id);
    await ref.read(phoneFilesProvider).open(PhoneFile(widget.item.fileName, bytes));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final ImportBatch(:fileName, :added, :account, :createdAt, :by, :fileId, :canUndo) = widget.item;
    return Padding(
      padding: const EdgeInsets.fromLTRB(Sizes.side, 8, 8, 8),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(fileName, style: context.styles.titleSmall),
                Text(
                  texts.importedInto(
                    rowsText(texts, added),
                    account ?? texts.severalAccounts,
                    momentText(createdAt, texts.localeName),
                    by,
                  ),
                  style: context.styles.bodySmall,
                ),
                FailureLine(failure),
              ],
            ),
          ),
          if (fileId != null)
            IconButton(
              tooltip: texts.openOriginalOf(fileName),
              onPressed: isBusy ? null : () => _open(fileId),
              icon: const Icon(LucideIcons.fileText, size: 18),
            ),
          if (canUndo)
            IconButton(
              tooltip: texts.undoImportOf(fileName),
              onPressed: isBusy ? null : () => _undo(texts),
              icon: const Icon(LucideIcons.undo2, size: 18),
            ),
        ],
      ),
    );
  }
}
