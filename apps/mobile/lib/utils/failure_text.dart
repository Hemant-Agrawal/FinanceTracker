import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/services/auth_service.dart';
import 'package:richebutler/services/file_reader.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/utils/server_words.dart';
import 'package:richebutler/version.dart';

/// What to tell a person about an error. The server's own words come first, because it knows best what to do next.
String failureText(Texts texts, Object error) => switch (error) {
  RequestFailure(kind: FailureKind.unreachable) => texts.unreachable,
  RequestFailure(kind: FailureKind.certificate) => texts.serverCertificate,
  RequestFailure(kind: FailureKind.refused, :final String message) => serverText(texts, message),
  SignInRefused(:final problem) => signInText(texts, problem),
  ServerTooOld(:final version) => texts.serverTooOld(version, oldestServer),
  PhoneFileFailure(problem: PhoneFileProblem.refused) => texts.photoRefused,
  PhoneFileFailure(problem: PhoneFileProblem.notReadable) => texts.photoUnreadable,
  PhoneFileFailure(problem: PhoneFileProblem.noApp) => texts.noAppOpens,
  ReaderFailure(:final message) => message,
  ReaderBroken() => texts.readerBroken,
  _ => texts.notResponding,
};

String signInText(Texts texts, SignInProblem problem) => switch (problem) {
  SignInProblem.wrongLogin => texts.wrongLogin,
  SignInProblem.invalidEmail => texts.emailInvalid,
  SignInProblem.tooManyTries => texts.tooManyTries,
  SignInProblem.passwordLocked => texts.passwordLocked,
  SignInProblem.codeWrong => texts.codeWrong,
  SignInProblem.codeTooLate => texts.codeTooLate,
  SignInProblem.codeLocked => texts.codeLocked,
  SignInProblem.codeTooMany => texts.codeTooMany,
  SignInProblem.passwordWrong => texts.passwordWrong,
};
