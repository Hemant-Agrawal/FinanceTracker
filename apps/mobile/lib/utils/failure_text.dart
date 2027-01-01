import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/services/auth_service.dart';
import 'package:richebutler/version.dart';

/// What to tell a person about an error. The server's own words come first, because it knows best what to do next.
String failureText(Texts texts, Object error) => switch (error) {
  RequestFailure(kind: FailureKind.unreachable) => texts.unreachable,
  RequestFailure(kind: FailureKind.certificate) => texts.serverCertificate,
  RequestFailure(kind: FailureKind.refused, :final String message) => message,
  ServerTooOld(:final version) => texts.serverTooOld(version, oldestServer),
  _ => texts.notResponding,
};
