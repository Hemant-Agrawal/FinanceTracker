import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/files_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/mail_provider.dart';
import 'package:richebutler_api/api.dart' show FilePassword, MailedStatement;

/// Has investment statements from the mail read while the app is open. Shows nothing of its own.
class MailedStatements extends ConsumerStatefulWidget {
  const MailedStatements({required this.child, super.key});

  final Widget child;

  @override
  ConsumerState<MailedStatements> createState() => _MailedStatementsState();
}

class _MailedStatementsState extends ConsumerState<MailedStatements> {
  bool _isReading = false;

  Future<void> _read(List<MailedStatement> found, List<FilePassword> passwords) async {
    final reader = ref.read(mailedReaderProvider);
    if (_isReading || reader.next(found, passwords).isEmpty) return;
    _isReading = true;
    // The reader needs a web view, so it is only there while there is something to read.
    final opener = ref.listenManual(statementOpenerProvider(Texts.of(context).localeName), (_, _) {});
    try {
      final isAnyRead = await reader.read(
        found,
        passwords,
        mail: ref.read(mailServiceProvider),
        files: ref.read(filesServiceProvider),
        opener: opener.read(),
      );
      if (isAnyRead && mounted) await ref.read(changesProvider).mail((_) async {});
    } finally {
      opener.close();
      _isReading = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    final found = ref.watch(mailedStatementsProvider).value ?? const <MailedStatement>[];
    if (found.isNotEmpty) {
      final passwords = ref.watch(filePasswordsProvider).value;
      if (passwords != null) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) _read(found, passwords);
        });
      }
    }
    return widget.child;
  }
}
