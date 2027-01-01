import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/files_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show FilePassword;

/// 1 row, or 1,234 rows.
String rowsText(Texts texts, int count) => count == 1 ? texts.oneRow : texts.manyRows(groupDigits('$count'));

/// The first few days, and how many more there are.
String daysText(Texts texts, List<String> days) {
  const most = 5;
  final shown = days.take(most).map((day) => Day(day).full(texts.localeName)).join(', ');
  return days.length > most ? texts.moreDays(shown, '${days.length - most}') : shown;
}

/// Something to look at twice, with a sign in front.
class Notice extends StatelessWidget {
  const Notice(this.text, {this.action, this.isGood = false, super.key});

  final String text;
  final Widget? action;
  final bool isGood;

  @override
  Widget build(BuildContext context) => Panel(
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 8,
      children: [
        Padding(
          padding: const EdgeInsets.only(top: 2),
          child: Icon(
            isGood ? LucideIcons.circleCheck : LucideIcons.triangleAlert,
            size: 16,
            color: isGood ? context.colors.gain : context.colors.due,
          ),
        ),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(text, style: context.styles.bodyMedium),
              ?action,
            ],
          ),
        ),
      ],
    ),
  );
}

/// Asks for the password of a file. Closes with it, and with whether to remember it.
class FilePasswordForm extends ConsumerStatefulWidget {
  const FilePasswordForm({required this.name, this.problem, super.key});

  final String name;

  /// Why the last one did not work.
  final String? problem;

  @override
  ConsumerState<FilePasswordForm> createState() => _FilePasswordFormState();
}

typedef TypedPassword = ({String password, bool isRemembered});

class _FilePasswordFormState extends ConsumerState<FilePasswordForm> {
  final _password = TextEditingController();
  bool _isRemembered = false;

  @override
  void dispose() {
    _password.dispose();
    super.dispose();
  }

  void _open() {
    if (_password.text.isEmpty) return;
    Navigator.of(context).pop<TypedPassword>((password: _password.text, isRemembered: _isRemembered));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final hints = [
      for (final item in ref.watch(filePasswordsProvider).value ?? const <FilePassword>[])
        if (item.hint != null) '${item.label}: ${item.hint}',
    ];
    return FormPage(
      title: texts.openFile,
      action: texts.openFile,
      failure: widget.problem == null ? null : FormProblem(widget.problem!),
      onSave: _open,
      children: [
        WordField(
          key: const Key('password'),
          label: texts.passwordOf(widget.name),
          controller: _password,
          hint: texts.passwordOfText,
          maxLength: 200,
          isPrivate: true,
        ),
        if (hints.isNotEmpty)
          Panel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(texts.yourHints, style: context.styles.titleSmall),
                for (final hint in hints) Text(hint, style: context.styles.bodyMedium),
              ],
            ),
          ),
        CheckboxListTile(
          value: _isRemembered,
          onChanged: (value) => setState(() => _isRemembered = value ?? false),
          contentPadding: EdgeInsets.zero,
          controlAffinity: ListTileControlAffinity.leading,
          title: Text(texts.rememberPassword, style: context.styles.bodyMedium),
        ),
      ],
    );
  }
}

/// Keeps the original after an import, and says so. The import itself is done, whatever happens here.
class KeepFile extends ConsumerStatefulWidget {
  const KeepFile(this.file, {this.import, this.holdings, this.accountId, super.key});

  final PhoneFile file;
  final String? import;

  /// An import of funds or stocks.
  final String? holdings;
  final String? accountId;

  @override
  ConsumerState<KeepFile> createState() => _KeepFileState();
}

class _KeepFileState extends ConsumerState<KeepFile> with Sending {
  bool _isKept = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _keep());
  }

  Future<void> _keep() async {
    if (!mounted) return;
    final kept = await send(
      () => ref
          .read(changesProvider)
          .files(
            (service) => service.keepStatement(
              widget.file,
              import: widget.import,
              holdings: widget.holdings,
              accountId: widget.accountId,
            ),
          ),
    );
    if (kept && mounted) setState(() => _isKept = true);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    if (failure != null) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(texts.originalNotKept, style: context.styles.titleSmall),
          FailureLine(failure),
          OutlinedButton(onPressed: _keep, child: Text(texts.tryAgain)),
        ],
      );
    }
    return Semantics(
      liveRegion: true,
      child: Text(_isKept ? texts.originalKept : texts.keepingOriginal, style: context.styles.bodySmall),
    );
  }
}
