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
  passwordWrong,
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
      await _api.call(
        () => isBackup ? _api.login.verifyBackupCode(body) : _api.login.verifyTwoFactorCode(body),
        isCode: true,
      );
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
    if (says('code')) return SignInProblem.codeWrong;
    return says('password') ? SignInProblem.passwordWrong : null;
  }

  /// Something about the own login, which asks for the password again.
  Future<T> _own<T>(Future<T> Function() request) async {
    try {
      return await request();
    } on RequestFailure catch (failure) {
      final problem = _codeProblem(failure);
      throw problem == null ? failure : SignInRefused(problem);
    }
  }

  /// How many phones and computers are logged in, with this one.
  Future<int> logins() async => (await _api.read(_api.login.listLogins)).length;

  Future<void> endOtherLogins() => _api.call(_api.login.endOtherLogins);

  /// The server also logs out all others.
  Future<void> changePassword(String current, String next) => _own(
    () => _api.call(
      () => _api.login.changePassword(
        PasswordChange(currentPassword: current, newPassword: next, revokeOtherSessions: true),
      ),
    ),
  );

  /// Nothing is asked for at the next login before [confirmTwoFactor].
  Future<TwoFactorSetup> startTwoFactor(String password) =>
      _own(() => _api.read(() => _api.login.startTwoFactor(OwnPassword(password: password))));

  Future<void> confirmTwoFactor(String code) => sendCode(code, isBackup: false, trustDevice: false);

  Future<List<String>> newBackupCodes(String password) async =>
      (await _own(() => _api.read(() => _api.login.newBackupCodes(OwnPassword(password: password))))).backupCodes;

  Future<void> stopTwoFactor(String password) =>
      _own(() => _api.call(() => _api.login.stopTwoFactor(OwnPassword(password: password))));

  Future<List<Passkey>> passkeys() => _api.read(_api.login.listPasskeys);

  Future<void> removePasskey(String id, String password) =>
      _own(() => _api.call(() => _api.login.removePasskey(PasskeyRemoval(id: id, password: password))));

  Future<void> signOut() async {
    try {
      await _api.call(_api.login.signOut);
    } on RequestFailure catch (failure) {
      // Already over on the server.
      if (!failure.isSignedOut) rethrow;
    }
  }
}
