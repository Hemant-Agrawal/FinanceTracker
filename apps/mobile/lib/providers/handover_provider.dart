import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/handover_service.dart';
import 'package:richebutler_api/api.dart';

final handoverServiceProvider = Provider.autoDispose((ref) => HandoverService(ref.watch(signedInProvider).api));

/// Empty when it is turned off on the server.
final handoverProvider = FutureProvider.autoDispose<Handover?>(
  (ref) async => ref.watch(signedInProvider).me.features['handover'] ?? false
      ? await ref.watch(handoverServiceProvider).get()
      : null,
);
