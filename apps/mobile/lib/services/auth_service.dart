import 'dart:convert';
import 'dart:typed_data';

import 'package:richebutler/api/api.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/version.dart';
import 'package:richebutler_api/api.dart';

/// Why someone did not get in. The messages of the login library are written for programmers, so the app has its own.
enum SignInProblem {
  wrongLogin,
  invalidEmail,
  tooManyTries,
  passwordLocked,
  codeWrong,
  codeTooLate,
  codeLocked,
  codeTooMany,
}

class SignInRefused implements Exception {
  const SignInRefused(this.problem);

  final SignInProblem problem;
}

/// The server has to be updated before the app can use it.
class ServerTooOld implements Exception {
  const ServerTooOld(this.version);

  final String version;
}

class AuthService {
  const AuthService(this._api);

  final Api _api;

  /// The picture of someone. Empty for people without one, and then their letters are shown.
  Future<Uint8List?> picture(String userId) => _api.call(() async {
    // The generated method for files makes text of them, so this takes the answer as it came.
    final answer = await _api.login.getPictureWithHttpInfo(userId);
    return answer.statusCode == 200 ? answer.bodyBytes : null;
  });

  /// Looks at the version by hand first. The generated client cannot read what an older server leaves out.
  Future<Me> me() async {
    final answer = await _api.call(() async {
      final answer = await _api.login.getMeWithHttpInfo();
      if (answer.statusCode != 200) throw ApiException(answer.statusCode, answer.body);
      return jsonDecode(utf8.decode(answer.bodyBytes));
    });
    if (answer case {'version': final String version} when isTooOld(version)) throw ServerTooOld(version);
    return _api.read(() async => Me.fromJson(answer));
  }

  /// Whether a code from an authenticator app is needed too. Until then, nobody is signed in.
  Future<bool> signIn(String email, String password) async {
    try {
      final answer = await _api.read(() => _api.login.signIn(SignIn(email: email, password: password)));
      return answer.twoFactorRedirect ?? false;
    } on RequestFailure catch (failure) {
      throw switch (failure.status) {
        401 => const SignInRefused(SignInProblem.wrongLogin),
        // Either too fast, or too many wrong passwords for this one email. The second takes an hour.
        429 when failure.message?.contains('wrong passwords') ?? false => const SignInRefused(
          SignInProblem.passwordLocked,
        ),
        429 => const SignInRefused(SignInProblem.tooManyTries),
        // The server is stricter about what an email looks like than the form.
        400 => const SignInRefused(SignInProblem.invalidEmail),
        _ => failure,
      };
    }
  }

  Future<void> sendCode(String code, {required bool isBackup, required bool trustDevice}) async {
    final body = TwoFactorCode(code: code, trustDevice: trustDevice);
    try {
      await _api.call(() => isBackup ? _api.login.verifyBackupCode(body) : _api.login.verifyTwoFactorCode(body));
    } on RequestFailure catch (failure) {
      final problem = _codeProblem(failure);
      throw problem == null ? failure : SignInRefused(problem);
    }
  }

  /// The same reading as in the browser, see explainCode in apps/web/src/data/api.ts.
  static SignInProblem? _codeProblem(RequestFailure failure) {
    bool says(String pattern) => RegExp(pattern, caseSensitive: false).hasMatch(failure.message ?? '');
    if (says('cookie|attempts. please request')) return SignInProblem.codeTooLate;
    if (says('locked')) return SignInProblem.codeLocked;
    if (failure.status == 429) return SignInProblem.codeTooMany;
    return says('code') ? SignInProblem.codeWrong : null;
  }

  Future<void> signOut() async {
    try {
      await _api.call(_api.login.signOut);
    } on RequestFailure catch (failure) {
      // Already over on the server.
      if (!failure.isSignedOut) rethrow;
    }
  }
}
