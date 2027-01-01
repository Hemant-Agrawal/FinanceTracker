import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/mail_service.dart';
import 'package:richebutler/services/mailed_reader.dart';
import 'package:richebutler_api/api.dart' show MailedStatement;

final mailServiceProvider = Provider.autoDispose((ref) => MailService(ref.watch(signedInProvider).api));

final gmailProvider = FutureProvider.autoDispose((ref) => ref.watch(mailServiceProvider).connection());

/// Investment statements from the mail that were not imported yet. None where that is off, or where the server is too
/// old for it.
final mailedStatementsProvider = FutureProvider.autoDispose<List<MailedStatement>>((ref) async {
  final features = ref.watch(signedInProvider).me.features;
  final isOn = (features['gmail'] ?? false) && (features['investments'] ?? false);
  return isOn ? ref.watch(mailServiceProvider).statements() : const [];
});

/// Kept as long as the app is open, because it knows which ones it tried.
final mailedReaderProvider = Provider((_) => MailedReader());
