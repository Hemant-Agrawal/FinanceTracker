import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/files_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show FilePassword, FilePasswordInput, StatementFile;

/// Every file that something was imported from, and the passwords that open them.
class StatementsPage extends ConsumerStatefulWidget {
  const StatementsPage({super.key});

  @override
  ConsumerState<StatementsPage> createState() => _StatementsPageState();
}

class _StatementsPageState extends ConsumerState<StatementsPage> {
  String? _accountId;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final statements = ref.watch(statementsProvider(null));
    final files = statements.value ?? const <StatementFile>[];
    final accounts = {
      for (final file in files)
        for (final account in file.accounts) account.id: account.name,
    }.entries.toList()..sort((a, b) => a.value.toLowerCase().compareTo(b.value.toLowerCase()));
    // The last file of an account can be gone by now.
    final chosen = accounts.any((account) => account.key == _accountId) ? _accountId : null;
    return SectionPage(
      title: texts.statements,
      subtitle: texts.statementsText,
      error: statements.hasValue ? statements.error : null,
      onRefresh: () =>
          Future.wait([ref.refresh(statementsProvider(null).future), ref.refresh(filePasswordsProvider.future)]),
      children: [
        if (accounts.length > 1)
          OptionTile<String?>(
            icon: const IconTile(icon: LucideIcons.landmark, tint: 0),
            label: texts.account,
            chosen: chosen,
            options: [(null, texts.allAccounts), for (final account in accounts) (account.key, account.value)],
            onChosen: (id) => setState(() => _accountId = id),
          ),
        switch (statements) {
          AsyncValue(hasValue: true) when files.isEmpty => Panel(
            child: Message(icon: LucideIcons.fileText, title: texts.noStatements, text: texts.noStatementsText),
          ),
          AsyncValue(hasValue: true) => Section(
            title: texts.files,
            children: [
              for (final file in files)
                if (chosen == null || file.accounts.any((account) => account.id == chosen))
                  StatementRow(file, key: ValueKey(file.id)),
            ],
          ),
          AsyncError(:final error) => Problem(
            text: failureText(texts, error),
            onRetry: () => ref.invalidate(statementsProvider(null)),
          ),
          _ => const Skeleton(height: 200),
        },
        const _Passwords(),
      ],
    );
  }
}

String? _periodOf(Texts texts, StatementFile file) {
  if (file.to == null) return null;
  final to = Day(file.to!).full(texts.localeName);
  if (file.from == null) return texts.untilDay(to);
  return file.from == file.to ? to : texts.fromTo(Day(file.from!).full(texts.localeName), to);
}

/// One file. A tap opens it in another app.
class StatementRow extends ConsumerStatefulWidget {
  const StatementRow(this.file, {this.isShort = false, super.key});

  final StatementFile file;

  /// On the page of its account, where it can only be opened.
  final bool isShort;

  @override
  ConsumerState<StatementRow> createState() => _StatementRowState();
}

class _StatementRowState extends ConsumerState<StatementRow> with Sending {
  void _open() => send(() async {
    final file = widget.file;
    final bytes = await ref.read(filesServiceProvider).readStatement(file.id);
    await ref.read(phoneFilesProvider).open(PhoneFile(file.name, bytes));
  });

  Future<void> _remove(Texts texts) async {
    final isSure = await confirm(context, title: texts.deleteFileAsk(widget.file.name), action: texts.delete);
    if (isSure && mounted) {
      await send(() => ref.read(changesProvider).files((service) => service.removeStatement(widget.file.id)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final file = widget.file;
    final about = [
      if (!widget.isShort) ...file.accounts.map((account) => account.name),
      ?_periodOf(texts, file),
    ].join(', ');
    return InkWell(
      onTap: isBusy ? null : _open,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(Sizes.side, 10, 8, 10),
        child: Row(
          children: [
            Expanded(
              child: Semantics(
                button: true,
                hint: texts.openNamed(file.name),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(file.name, style: context.styles.titleSmall),
                    if (about.isNotEmpty) Text(about, style: context.styles.bodyMedium),
                    if (!widget.isShort)
                      Text(
                        [
                          texts.keptAt(momentText(file.createdAt, texts.localeName)),
                          if (file.isLocked) texts.opensWithPassword,
                        ].join('. '),
                        style: context.styles.bodySmall,
                      ),
                    FailureLine(failure),
                  ],
                ),
              ),
            ),
            if (isBusy)
              Padding(
                padding: const EdgeInsets.all(14),
                child: SizedBox.square(
                  dimension: 20,
                  child: CircularProgressIndicator(strokeWidth: 2, semanticsLabel: texts.loading),
                ),
              )
            else if (!widget.isShort)
              IconButton(
                tooltip: texts.deleteNamed(file.name),
                onPressed: () => _remove(texts),
                icon: Icon(LucideIcons.trash2, size: 18, color: context.colors.muted),
              ),
          ],
        ),
      ),
    );
  }
}

class _Passwords extends ConsumerWidget {
  const _Passwords();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final passwords = ref.watch(filePasswordsProvider);
    return Section(
      title: texts.filePasswords,
      action: TextButton(
        onPressed: () => openForm<void>(context, const _PasswordForm()),
        child: Text(texts.add, semanticsLabel: '${texts.add}: ${texts.filePassword}'),
      ),
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(Sizes.side, 12, Sizes.side, 12),
          child: Text(texts.filePasswordsText, style: context.styles.bodyMedium),
        ),
        if (passwords.hasError && !passwords.hasValue)
          Problem(text: failureText(texts, passwords.error!), onRetry: () => ref.invalidate(filePasswordsProvider)),
        for (final item in passwords.value ?? const <FilePassword>[]) _Password(item, key: ValueKey(item)),
      ],
    );
  }
}

/// Shows the password for half a minute after a tap, then hides it again. Also when someone leaves the app.
class _Password extends ConsumerStatefulWidget {
  const _Password(this.item, {super.key});

  final FilePassword item;

  @override
  ConsumerState<_Password> createState() => _PasswordState();
}

class _PasswordState extends ConsumerState<_Password> with Sending, WidgetsBindingObserver {
  static const _shownFor = Duration(seconds: 30);

  String? _shown;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    super.dispose();
  }

  /// Already while it goes to the background, or the picture among the open apps would show it.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed && _shown != null) _hide();
  }

  void _hide() {
    _timer?.cancel();
    if (mounted) setState(() => _shown = null);
  }

  void _show() => send(() async {
    final opened = await ref.read(filesServiceProvider).openPasswords();
    if (!mounted) return;
    _timer = Timer(_shownFor, _hide);
    setState(() => _shown = opened.where((one) => one.id == widget.item.id).firstOrNull?.password);
  });

  Future<void> _remove(Texts texts) async {
    final isSure = await confirm(context, title: texts.deleteForGood(widget.item.label), action: texts.delete);
    if (isSure && mounted) {
      await send(() => ref.read(changesProvider).files((service) => service.removePassword(widget.item.id)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final FilePassword(:label, :hint, :hasPassword) = widget.item;
    return Padding(
      padding: const EdgeInsets.fromLTRB(Sizes.side, 8, 8, 8),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: context.styles.titleSmall),
                if (hint != null) Text(hint, style: context.styles.bodySmall),
                if (_shown case final password?)
                  Text(password, style: context.styles.bodyMedium!.copyWith(fontFamily: 'monospace')),
                if (!hasPassword && hint == null) Text(texts.passwordLost, style: context.styles.bodySmall),
                FailureLine(failure),
              ],
            ),
          ),
          if (hasPassword)
            TextButton(
              onPressed: isBusy ? null : (_shown == null ? _show : _hide),
              child: Text(
                _shown == null ? texts.show : texts.hide,
                semanticsLabel: _shown == null ? texts.showPasswordOf(label) : texts.hidePasswordOf(label),
              ),
            ),
          IconButton(
            tooltip: texts.deleteNamed(label),
            onPressed: isBusy ? null : () => _remove(texts),
            icon: Icon(LucideIcons.trash2, size: 18, color: context.colors.muted),
          ),
        ],
      ),
    );
  }
}

class _PasswordForm extends ConsumerStatefulWidget {
  const _PasswordForm();

  @override
  ConsumerState<_PasswordForm> createState() => _PasswordFormState();
}

class _PasswordFormState extends ConsumerState<_PasswordForm> with Sending {
  final _label = TextEditingController();
  final _password = TextEditingController();
  final _hint = TextEditingController();

  @override
  void dispose() {
    _label.dispose();
    _password.dispose();
    _hint.dispose();
    super.dispose();
  }

  void _save() => sendAndClose(
    () => ref
        .read(changesProvider)
        .files(
          (service) => service.savePassword(
            FilePasswordInput(
              label: _label.text,
              // Spaces can be part of it.
              password: _password.text.isEmpty ? null : _password.text,
              hint: _hint.text.trim().isEmpty ? null : _hint.text,
            ),
          ),
        ),
  );

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.filePassword,
      action: texts.save,
      failure: failure,
      isBusy: isBusy,
      onSave: _save,
      children: [
        WordField(
          key: const Key('label'),
          label: texts.whatIsItFor,
          controller: _label,
          example: texts.passwordForExample,
          hint: texts.samePasswordName,
        ),
        WordField(
          key: const Key('password'),
          label: texts.password,
          controller: _password,
          hint: texts.onlyHint,
          maxLength: 200,
          isPrivate: true,
        ),
        WordField(
          key: const Key('hint'),
          label: texts.hint,
          controller: _hint,
          example: texts.hintExample,
          maxLength: 200,
        ),
      ],
    );
  }
}
