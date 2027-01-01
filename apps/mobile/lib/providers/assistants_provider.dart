import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/assistants_service.dart';

final assistantsServiceProvider = Provider.autoDispose((ref) => AssistantsService(ref.watch(signedInProvider).api));

final assistantsProvider = FutureProvider.autoDispose((ref) => ref.watch(assistantsServiceProvider).connections());

/// What assistants asked for, with what was decided.
final aiRequestsProvider = FutureProvider.autoDispose((ref) => ref.watch(assistantsServiceProvider).requests());

final apiKeysProvider = FutureProvider.autoDispose((ref) => ref.watch(assistantsServiceProvider).keys());
