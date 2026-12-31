import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/l10n/generated/texts.dart';

/// What to tell a person about an error. The server's own words come first, because it knows best what to do next.
String failureText(Texts texts, Object error) => switch (error) {
  RequestFailure(kind: FailureKind.unreachable) => texts.unreachable,
  RequestFailure(kind: FailureKind.certificate) => texts.serverCertificate,
  RequestFailure(kind: FailureKind.refused, :final String message) => message,
  _ => texts.notResponding,
};
