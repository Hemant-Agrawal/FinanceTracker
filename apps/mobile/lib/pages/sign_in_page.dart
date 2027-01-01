import 'package:flutter/services.dart' show TextInput;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/auth_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/night.dart';

String signInText(Texts texts, SignInProblem problem) => switch (problem) {
  SignInProblem.wrongLogin => texts.wrongLogin,
  SignInProblem.invalidEmail => texts.emailInvalid,
  SignInProblem.tooManyTries => texts.tooManyTries,
  SignInProblem.passwordLocked => texts.passwordLocked,
  SignInProblem.codeWrong => texts.codeWrong,
  SignInProblem.codeTooLate => texts.codeTooLate,
  SignInProblem.codeLocked => texts.codeLocked,
  SignInProblem.codeTooMany => texts.codeTooMany,
};

class SignInPage extends ConsumerStatefulWidget {
  const SignInPage(this.session, {super.key});

  final SignedOut session;

  @override
  ConsumerState<SignInPage> createState() => _SignInPageState();
}

class _SignInPageState extends ConsumerState<SignInPage> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _isBusy = false;
  bool _showsHelp = false;
  String? _emailError;
  String? _passwordError;
  Object? _failure;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  void _clear() => setState(() {
    _emailError = null;
    _passwordError = null;
    _failure = null;
  });

  Future<void> _signIn() async {
    if (_isBusy) return;
    final texts = Texts.of(context);
    final email = _email.text.trim();
    _clear();
    setState(() {
      if (email.isEmpty) {
        _emailError = texts.emailMissing;
      } else if (!RegExp(r'^\S+@\S+$').hasMatch(email)) {
        _emailError = texts.emailInvalid;
      }
      if (_password.text.isEmpty) _passwordError = texts.passwordMissing;
    });
    if (_emailError != null || _passwordError != null) return;
    setState(() => _isBusy = true);
    try {
      await ref.read(sessionProvider.notifier).signIn(email, _password.text);
      TextInput.finishAutofillContext();
    } on SignInRefused catch (refused) {
      if (!mounted) return;
      setState(() {
        switch (refused.problem) {
          case SignInProblem.wrongLogin:
            _passwordError = texts.wrongLogin;
          case SignInProblem.invalidEmail:
            _emailError = texts.emailInvalid;
          case _:
            _failure = refused;
        }
      });
    } on Exception catch (failure) {
      if (mounted) setState(() => _failure = failure);
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    // The page is always dark, whatever the rest of the app is.
    const colors = AppColors.dark;
    final address = widget.session.address;
    final home = widget.session.api.route.home?.address;
    return NightPage(
      title: texts.signInTitle(appName),
      text: texts.signInText,
      children: [
        if (!address.isEncrypted)
          NightNote(texts.notEncrypted, color: colors.due, icon: LucideIcons.lockOpen)
        else if (home != null && !home.isEncrypted)
          NightNote(texts.homeSignIn(home.origin), color: colors.due, icon: LucideIcons.lockOpen),
        if (_failure case final failure?)
          NightNote(
            failure is SignInRefused ? signInText(texts, failure.problem) : failureText(texts, failure),
            color: colors.loss,
          )
        else if (widget.session.hasEnded)
          NightNote(texts.sessionEnded),
        NightField(
          label: texts.email,
          controller: _email,
          error: _emailError,
          keyboard: TextInputType.emailAddress,
          autofill: const [AutofillHints.username, AutofillHints.email],
          action: TextInputAction.next,
          onChanged: _clear,
        ),
        const SizedBox(height: 16),
        NightField(
          label: texts.password,
          controller: _password,
          error: _passwordError,
          isPassword: true,
          autofill: const [AutofillHints.password],
          action: TextInputAction.go,
          onChanged: _clear,
          onSubmitted: _signIn,
        ),
        Align(
          alignment: Alignment.centerRight,
          child: TextButton(
            onPressed: () => setState(() => _showsHelp = !_showsHelp),
            child: Text(texts.forgotPassword),
          ),
        ),
        if (_showsHelp)
          Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: Text(
              texts.forgotText(address.origin),
              style: darkTheme.textTheme.bodyMedium!.copyWith(color: colors.muted),
            ),
          ),
        const SizedBox(height: 4),
        NightButton(label: texts.signIn, icon: LucideIcons.logIn, isBusy: _isBusy, onPressed: _signIn),
        const SizedBox(height: 24),
        Text(
          address.origin,
          textAlign: TextAlign.center,
          style: darkTheme.textTheme.bodyMedium!.copyWith(color: colors.muted),
        ),
        TextButton(
          onPressed: _isBusy ? null : () => ref.read(sessionProvider.notifier).forgetServer(),
          child: Text(texts.changeServer),
        ),
      ],
    );
  }
}
