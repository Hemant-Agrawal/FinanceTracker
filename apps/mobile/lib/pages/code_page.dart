import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/sign_in_page.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/auth_service.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/night.dart';

/// The second step for people who use an authenticator app.
class CodePage extends ConsumerStatefulWidget {
  const CodePage({super.key});

  @override
  ConsumerState<CodePage> createState() => _CodePageState();
}

class _CodePageState extends ConsumerState<CodePage> {
  final _code = TextEditingController();
  bool _isBackup = false;
  bool _trustsDevice = false;
  bool _isBusy = false;
  String? _error;

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    if (_isBusy) return;
    final texts = Texts.of(context);
    // Apps show the code with a space in the middle.
    final code = _code.text.replaceAll(RegExp(r'\s'), '');
    if (_isBackup ? code.isEmpty : !RegExp(r'^\d{6}$').hasMatch(code)) {
      setState(() => _error = _isBackup ? texts.backupMissing : texts.codeInvalid);
      return;
    }
    setState(() {
      _isBusy = true;
      _error = null;
    });
    try {
      await ref.read(sessionProvider.notifier).sendCode(code, isBackup: _isBackup, trustDevice: _trustsDevice);
    } on Exception catch (failure) {
      if (!mounted) return;
      _code.clear();
      setState(() {
        _error = failure is SignInRefused ? signInText(texts, failure.problem) : failureText(texts, failure);
      });
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return NightPage(
      title: texts.signInTitle(appName),
      text: texts.codeText,
      children: [
        NightField(
          key: ValueKey(_isBackup),
          label: _isBackup ? texts.backupCode : texts.code,
          hint: _isBackup ? texts.backupHint : texts.codeHint,
          controller: _code,
          error: _error,
          autofocus: true,
          keyboard: _isBackup ? TextInputType.visiblePassword : TextInputType.number,
          autofill: _isBackup ? null : const [AutofillHints.oneTimeCode],
          action: TextInputAction.go,
          onChanged: () => setState(() => _error = null),
          onSubmitted: _send,
        ),
        const SizedBox(height: 8),
        CheckboxListTile(
          contentPadding: EdgeInsets.zero,
          controlAffinity: ListTileControlAffinity.leading,
          value: _trustsDevice,
          onChanged: (value) => setState(() => _trustsDevice = value ?? false),
          title: Text(texts.trustDevice),
        ),
        const SizedBox(height: 8),
        NightButton(label: texts.signIn, icon: LucideIcons.logIn, isBusy: _isBusy, onPressed: _send),
        const SizedBox(height: 8),
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          children: [
            TextButton(
              onPressed: _isBusy ? null : () => ref.read(sessionProvider.notifier).startOver(),
              child: Text(texts.back),
            ),
            TextButton(
              onPressed: () {
                _code.clear();
                setState(() {
                  _isBackup = !_isBackup;
                  _error = null;
                });
              },
              child: Text(_isBackup ? texts.useApp : texts.useBackup),
            ),
          ],
        ),
      ],
    );
  }
}
