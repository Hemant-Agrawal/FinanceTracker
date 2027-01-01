import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/files_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/file_reader.dart';
import 'package:richebutler/services/import_service.dart';
import 'package:richebutler/services/statement_opener.dart';
import 'package:richebutler_api/api.dart' show CategoryKind;

final importServiceProvider = Provider.autoDispose((ref) => ImportService(ref.watch(signedInProvider).api));

/// Reads files on the phone, and says what is wrong in this language. Gone with the last page that uses it.
final fileReaderProvider = Provider.autoDispose.family<FileReader, String>((ref, language) {
  final reader = WebFileReader(language);
  ref.onDispose(reader.close);
  return reader;
});

final statementOpenerProvider = Provider.autoDispose.family(
  (ref, String language) => StatementOpener(
    ref.watch(fileReaderProvider(language)),
    ref.watch(importServiceProvider),
    ref.watch(filesServiceProvider),
  ),
);

/// What the server can read by itself or with AI.
final readersProvider = FutureProvider.autoDispose((ref) => ref.watch(importServiceProvider).readers());

final pastImportsProvider = FutureProvider.autoDispose((ref) => ref.watch(importServiceProvider).past());

/// Files of funds and stocks.
final pastHoldingImportsProvider = FutureProvider.autoDispose((ref) => ref.watch(importServiceProvider).pastHoldings());

typedef SuggestionFor = ({String spaceId, CategoryKind kind, String text});

/// The category a new entry most likely has. Only a help, so it is asked once.
final suggestedCategoryProvider = FutureProvider.autoDispose.family(
  (ref, SuggestionFor entry) => ref.watch(importServiceProvider).suggestCategory(entry.spaceId, entry.kind, entry.text),
  retry: (_, _) => null,
);
