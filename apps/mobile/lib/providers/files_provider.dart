import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/files_service.dart';

final filesServiceProvider = Provider.autoDispose((ref) => FilesService(ref.watch(signedInProvider).api));

/// Photos and PDFs of one transaction.
final attachmentsProvider = FutureProvider.autoDispose.family(
  (ref, String transactionId) => ref.watch(filesServiceProvider).ofTransaction(transactionId),
);

/// The picture itself. Kept while it can be seen.
final attachedPictureProvider = FutureProvider.autoDispose.family(
  (ref, String id) => ref.watch(filesServiceProvider).read(id),
);

/// The statements someone imported, of one account or all of them.
final statementsProvider = FutureProvider.autoDispose.family(
  (ref, String? accountId) => ref.watch(filesServiceProvider).statements(accountId: accountId),
);

/// The statement a transaction came from.
final statementOfProvider = FutureProvider.autoDispose.family(
  (ref, String transactionId) => ref.watch(filesServiceProvider).statementOf(transactionId),
);

final filePasswordsProvider = FutureProvider.autoDispose((ref) => ref.watch(filesServiceProvider).passwords());
