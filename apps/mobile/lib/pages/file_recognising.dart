import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/cas_import_page.dart';
import 'package:richebutler/pages/demat_import_page.dart';
import 'package:richebutler/pages/passbook_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/file_reader.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/services/statement_opener.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/import_parts.dart';
import 'package:richebutler_api/api.dart' show Account, FilePasswordInput;

/// Opens files and takes each to where it belongs.
mixin Recognising<T extends ConsumerStatefulWidget> on ConsumerState<T> {
  StatementOpener get opener => ref.read(statementOpenerProvider(Texts.of(context).localeName));

  /// Says what a file is, after its password if it needs one. Empty when they gave up.
  Future<Recognised?> recognise(PhoneFile file, {required List<Account> accounts, String password = ''}) async {
    String? problem;
    var typed = password;
    var isRemembered = false;
    while (true) {
      try {
        final found = await opener.recognise(file, accounts: accounts, typed: typed);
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

  /// Opens the page for a file about investments. Answers false for the statement of a bank or card.
  Future<bool> openInvestments(PhoneFile file, Recognised found, {Future<void> Function()? onImported}) async {
    final texts = Texts.of(context);
    if (found.kind == 'upstoxFunds') throw FormProblem(texts.upstoxFunds);
    if (found.kind == 'upstoxDemat') throw FormProblem(texts.upstoxDemat);
    final passbook = passbooks[found.kind];
    if (passbook == null && !holdingFiles.contains(found.kind)) return false;
    if (!(ref.read(signedInProvider).me.features['investments'] ?? false)) throw FormProblem(texts.investmentsOff);
    if (passbook != null) {
      final value = await opener.passbook(file, password: found.password, kind: passbook);
      if (mounted) await openPassbook(context, ref, passbook, (file: file, value: value));
      return true;
    }
    final rows = await opener.holdingRows(file, password: found.password, kind: found.kind);
    if (!mounted) return true;
    if (found.kind == 'cas') {
      await openForm<void>(context, CasImportPage(file: file, rows: rows, onImported: onImported));
      return true;
    }
    final statement = await ref.read(importServiceProvider).readDemat(rows);
    if (!mounted) return true;
    await openForm<void>(
      context,
      DematImportPage(file: file, rows: rows, statement: statement, onImported: onImported),
    );
    return true;
  }
}
