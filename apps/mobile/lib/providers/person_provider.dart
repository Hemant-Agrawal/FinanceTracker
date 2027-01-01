import 'package:flutter/foundation.dart' show immutable;
import 'package:flutter/services.dart' show PlatformException;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_timezone/flutter_timezone.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/auth_service.dart';
import 'package:richebutler/services/history_filter.dart';
import 'package:richebutler/services/person_service.dart';
import 'package:richebutler/utils/history_words.dart';
import 'package:richebutler/utils/server_words.dart';
import 'package:richebutler_api/api.dart';

final personServiceProvider = Provider.autoDispose((ref) => PersonService(ref.watch(signedInProvider).api));

final authServiceProvider = Provider.autoDispose((ref) => AuthService(ref.watch(signedInProvider).api));

final loginsProvider = FutureProvider.autoDispose((ref) => ref.watch(authServiceProvider).logins());

final passkeysProvider = FutureProvider.autoDispose((ref) => ref.watch(authServiceProvider).passkeys());

/// The dot on the picture in the bar. It only says that there is something, so an error is not worth a word.
final unreadProvider = FutureProvider.autoDispose((ref) => ref.watch(personServiceProvider).unread());

final notificationsProvider = FutureProvider.autoDispose.family(
  (ref, ({bool unreadOnly, int count}) asked) =>
      ref.watch(personServiceProvider).notifications(unreadOnly: asked.unreadOnly, count: asked.count),
);

/// What the phone calls its timezone, such as Asia/Kolkata. Empty when it does not say.
final timezoneProvider = FutureProvider<String?>((_) async {
  try {
    return (await FlutterTimezone.getLocalTimezone()).identifier;
  } on PlatformException {
    return null;
  }
});

/// The countries of the world by their code, as they are called in a language.
final countriesProvider = FutureProvider.family(
  (_, String language) async =>
      ((await readWords('countries'))[language]! as Map<String, Object?>).cast<String, String>(),
);

/// The part of the history that was read so far.
@immutable
class LoadedHistory {
  const LoadedHistory({
    required this.rows,
    required this.total,
    required this.hasMore,
    this.isLoadingMore = false,
    this.moreFailure,
  });

  final List<HistoryItem> rows;

  /// How many there are, with those that were not read.
  final int total;
  final bool hasMore;
  final bool isLoadingMore;
  final Object? moreFailure;

  LoadedHistory _waiting({required bool isLoading, Object? failure}) =>
      LoadedHistory(rows: rows, total: total, hasMore: hasMore, isLoadingMore: isLoading, moreFailure: failure);
}

class HistoryNotifier extends AsyncNotifier<LoadedHistory> {
  HistoryNotifier(this.filter);

  final HistoryFilter filter;

  @override
  Future<LoadedHistory> build() async {
    final service = ref.watch(personServiceProvider);
    await loadHistoryWords();
    final page = await service.history(filter);
    return LoadedHistory(rows: page.rows, total: page.total, hasMore: page.rows.length >= PersonService.historySize);
  }

  Future<void> loadMore() async {
    final now = state.value;
    if (now == null || state.isLoading || now.isLoadingMore || !now.hasMore) return;
    final waiting = now._waiting(isLoading: true);
    state = AsyncData(waiting);
    bool isCurrent() => ref.mounted && identical(state.value, waiting) && !state.isLoading;
    try {
      final next = await ref.read(personServiceProvider).history(filter, before: now.rows.last.id);
      if (!isCurrent()) return;
      state = AsyncData(
        LoadedHistory(
          rows: [...now.rows, ...next.rows],
          total: now.total,
          hasMore: next.rows.length >= PersonService.historySize,
        ),
      );
    } on Exception catch (failure) {
      if (isCurrent()) state = AsyncData(now._waiting(isLoading: false, failure: failure));
    }
  }
}

final historyProvider = AsyncNotifierProvider.autoDispose.family<HistoryNotifier, LoadedHistory, HistoryFilter>(
  HistoryNotifier.new,
);
