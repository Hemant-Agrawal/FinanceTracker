import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/night.dart';

/// For a login an admin made. The server answers nothing else before the password is their own.
class OwnPasswordPage extends ConsumerStatefulWidget {
  const OwnPasswordPage(this.session, {super.key});

  final NeedsOwnPassword session;

  @override
  ConsumerState<OwnPasswordPage> createState() => _OwnPasswordPageState();
}

class _OwnPasswordPageState extends ConsumerState<OwnPasswordPage> {
  final _given = TextEditingController();
  final _own = TextEditingController();
  bool _isBusy = false;
  String? _givenError;
  String? _ownError;
  Object? _failure;

  @override
  void dispose() {
    _given.dispose();
    _own.dispose();
    super.dispose();
  }

  void _clear() => setState(() {
    _givenError = null;
    _ownError = null;
    _failure = null;
  });

  Future<void> _save() async {
    final texts = Texts.of(context);
    setState(() {
      _failure = null;
      _givenError = _given.text.isEmpty ? texts.passwordMissing : null;
      _ownError = _own.text.length < 10 ? texts.passwordShort : null;
    });
    if (_givenError != null || _ownError != null) return;
    setState(() => _isBusy = true);
    try {
      await ref.read(sessionProvider.notifier).chooseOwnPassword(_given.text, _own.text);
    } on Exception catch (failure) {
      if (mounted) setState(() => _failure = failure);
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return NightPage(
      title: texts.ownPasswordTitle,
      text: texts.ownPasswordText,
      children: [
        if (_failure case final failure?) NightNote(failureText(texts, failure), color: AppColors.dark.loss),
        NightField(
          label: texts.givenPassword,
          controller: _given,
          error: _givenError,
          isPassword: true,
          autofill: const [AutofillHints.password],
          action: TextInputAction.next,
          onChanged: _clear,
        ),
        const SizedBox(height: 16),
        NightField(
          label: texts.newPassword,
          controller: _own,
          error: _ownError,
          isPassword: true,
          autofill: const [AutofillHints.newPassword],
          action: TextInputAction.go,
          onChanged: _clear,
          onSubmitted: _save,
        ),
        const SizedBox(height: 16),
        NightButton(label: texts.changePassword, icon: LucideIcons.keyRound, isBusy: _isBusy, onPressed: _save),
        TextButton(
          onPressed: _isBusy ? null : () => ref.read(sessionProvider.notifier).startOver(),
          child: Text(texts.logOut),
        ),
      ],
    );
  }
}
