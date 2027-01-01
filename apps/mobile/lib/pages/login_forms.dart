import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/link_provider.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/link_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/password_field.dart';
import 'package:richebutler_api/api.dart' show Passkey, TwoFactorSetup;

String passkeyName(Texts texts, Passkey passkey) => switch (passkey.name) {
  final name? when name.isNotEmpty => name,
  _ => texts.passkeyWord,
};

/// Closes with true once the password is another one.
class PasswordForm extends ConsumerStatefulWidget {
  const PasswordForm({super.key});

  @override
  ConsumerState<PasswordForm> createState() => _PasswordFormState();
}

class _PasswordFormState extends ConsumerState<PasswordForm> with Sending {
  final _now = TextEditingController();
  final _next = TextEditingController();

  @override
  void dispose() {
    _now.dispose();
    _next.dispose();
    super.dispose();
  }

  Future<void> _save(Texts texts) async {
    final navigator = Navigator.of(context);
    final isChanged = await send(() async {
      if (_now.text.isEmpty) throw FormProblem(texts.passwordMissing);
      if (_next.text.length < 10) throw FormProblem(texts.passwordShort);
      await ref.read(authServiceProvider).changePassword(_now.text, _next.text);
      ref.invalidate(loginsProvider);
      TextInput.finishAutofillContext();
    });
    if (isChanged && mounted) navigator.pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.changePassword,
      action: texts.saveChanges,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        AutofillGroup(
          child: Column(
            spacing: Sizes.gap,
            children: [
              PasswordField(key: const Key('current'), label: texts.currentPassword, controller: _now),
              PasswordField(
                key: const Key('new'),
                label: texts.newPassword,
                controller: _next,
                hint: texts.atLeastTen,
                isNew: true,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Everything here asks for the password again, so an unlocked phone is not enough.
mixin _WithPassword<T extends ConsumerStatefulWidget> on ConsumerState<T>, Sending<T> {
  final _password = TextEditingController();

  @override
  void dispose() {
    _password.dispose();
    super.dispose();
  }

  Widget askPassword(
    Texts texts, {
    required String title,
    required String action,
    required String text,
    required Future<void> Function(String password) onPassword,
    bool closes = false,
  }) {
    Future<void> change() {
      if (_password.text.isEmpty) throw FormProblem(texts.passwordMissing);
      return onPassword(_password.text);
    }

    return FormPage(
      title: title,
      action: action,
      isBusy: isBusy,
      failure: failure,
      onSave: () => closes ? sendAndClose(change) : send(change),
      children: [
        Text(text, style: context.styles.bodyMedium),
        PasswordField(key: const Key('password'), label: texts.yourPassword, controller: _password),
      ],
    );
  }
}

/// Connects an authenticator app, which is mostly on this same phone. So it is opened with a link, where the website
/// shows a picture to scan.
class TwoFactorOnForm extends ConsumerStatefulWidget {
  const TwoFactorOnForm({super.key});

  @override
  ConsumerState<TwoFactorOnForm> createState() => _TwoFactorOnFormState();
}

class _TwoFactorOnFormState extends ConsumerState<TwoFactorOnForm> with Sending, _WithPassword {
  final _code = TextEditingController();
  TwoFactorSetup? _setup;
  bool _isOn = false;
  bool _hasNoApp = false;

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  Future<void> _start(String password) async {
    final setup = await ref.read(authServiceProvider).startTwoFactor(password);
    if (mounted) setState(() => _setup = setup);
  }

  Future<void> _confirm(Texts texts) => send(() async {
    final code = _code.text.replaceAll(RegExp(r'\s'), '');
    if (code.length != 6) throw FormProblem(texts.codeInvalid);
    _code.clear();
    await ref.read(authServiceProvider).confirmTwoFactor(code);
    await ref.read(changesProvider).refreshPerson();
    if (mounted) setState(() => _isOn = true);
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final setup = _setup;
    if (setup == null) {
      return askPassword(
        texts,
        title: texts.twoFactorTurnOn,
        action: texts.continueAction,
        text: texts.needAuthenticator,
        onPassword: _start,
      );
    }
    if (_isOn) return BackupCodesPage(setup.backupCodes);
    final address = Uri.parse(setup.totpURI);
    final key = (address.queryParameters['secret'] ?? '').replaceAllMapped(
      RegExp('.{4}(?=.)'),
      (part) => '${part[0]} ',
    );
    return FormPage(
      title: texts.twoFactorTurnOn,
      action: texts.turnOn,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _confirm(texts),
      children: [
        Text(texts.authenticatorHere, style: context.styles.bodyMedium),
        OutlinedButton.icon(
          onPressed: () async {
            final isOpen = await ref.read(openLinkProvider)(address);
            if (mounted) setState(() => _hasNoApp = !isOpen);
          },
          icon: const Icon(LucideIcons.externalLink, size: 16),
          label: Text(texts.openAuthenticator),
        ),
        if (_hasNoApp) Text(texts.noAuthenticator, style: context.styles.bodySmall),
        CopyLine(label: texts.authenticatorKey, value: key),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 6,
          children: [
            Text(texts.codeFromApp, style: context.styles.bodySmall),
            TextField(
              key: const Key('code'),
              controller: _code,
              maxLength: 7,
              keyboardType: TextInputType.number,
              autofillHints: const [AutofillHints.oneTimeCode],
              decoration: const InputDecoration(counterText: ''),
            ),
          ],
        ),
      ],
    );
  }
}

/// Shown only once.
class BackupCodesPage extends StatelessWidget {
  const BackupCodesPage(this.codes, {super.key});

  final List<String> codes;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.newBackupCodes,
      action: texts.savedThem,
      onSave: () => Navigator.of(context).pop(),
      children: [
        Text(texts.saveTheseNow, style: context.styles.titleSmall),
        Text(texts.codesOnce, style: context.styles.bodyMedium),
        Panel(child: SelectableText(codes.join('\n'), style: context.styles.titleSmall)),
        Text(texts.keepAway, style: context.styles.bodySmall),
        OutlinedButton.icon(
          onPressed: () async {
            final messenger = ScaffoldMessenger.of(context);
            await Clipboard.setData(ClipboardData(text: codes.join('\n')));
            messenger.showSnackBar(SnackBar(content: Text(texts.linkCopied)));
          },
          icon: const Icon(LucideIcons.copy, size: 16),
          label: Text(texts.copyLink),
        ),
      ],
    );
  }
}

class NewCodesForm extends ConsumerStatefulWidget {
  const NewCodesForm({super.key});

  @override
  ConsumerState<NewCodesForm> createState() => _NewCodesFormState();
}

class _NewCodesFormState extends ConsumerState<NewCodesForm> with Sending, _WithPassword {
  List<String>? _codes;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    if (_codes case final codes?) return BackupCodesPage(codes);
    return askPassword(
      texts,
      title: texts.newBackupCodes,
      action: texts.makeNewCodes,
      text: texts.oldCodesStop,
      onPassword: (password) async {
        final codes = await ref.read(authServiceProvider).newBackupCodes(password);
        if (mounted) setState(() => _codes = codes);
      },
    );
  }
}

class TwoFactorOffForm extends ConsumerStatefulWidget {
  const TwoFactorOffForm({super.key});

  @override
  ConsumerState<TwoFactorOffForm> createState() => _TwoFactorOffFormState();
}

class _TwoFactorOffFormState extends ConsumerState<TwoFactorOffForm> with Sending, _WithPassword {
  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return askPassword(
      texts,
      title: texts.twoFactorTurnOff,
      action: texts.turnOff,
      text: texts.passwordEnough,
      closes: true,
      onPassword: (password) async {
        await ref.read(authServiceProvider).stopTwoFactor(password);
        await ref.read(changesProvider).refreshPerson();
      },
    );
  }
}

class RemovePasskeyForm extends ConsumerStatefulWidget {
  const RemovePasskeyForm(this.passkey, {super.key});

  final Passkey passkey;

  @override
  ConsumerState<RemovePasskeyForm> createState() => _RemovePasskeyFormState();
}

class _RemovePasskeyFormState extends ConsumerState<RemovePasskeyForm> with Sending, _WithPassword {
  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return askPassword(
      texts,
      title: texts.removeNamed(passkeyName(texts, widget.passkey)),
      action: texts.remove,
      text: texts.passkeyRemoveText,
      closes: true,
      onPassword: (password) async {
        await ref.read(authServiceProvider).removePasskey(widget.passkey.id, password);
        ref.invalidate(passkeysProvider);
      },
    );
  }
}
