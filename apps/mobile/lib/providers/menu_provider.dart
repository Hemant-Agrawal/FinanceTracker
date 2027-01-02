import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/assistants_provider.dart';
import 'package:richebutler/providers/session_provider.dart';

/// The group of the menu that was open last, so it still is when the menu opens again. Empty when all are closed.
class OpenGroupNotifier extends Notifier<String?> {
  @override
  String? build() => null;

  void open(String group) => state = group;
}

final openGroupProvider = NotifierProvider<OpenGroupNotifier, String?>(OpenGroupNotifier.new);

/// Changes of AI assistants that wait for a yes or no of this person.
final waitingRequestsProvider = Provider.autoDispose<int>((ref) {
  if (!(ref.watch(signedInProvider).me.features['ai'] ?? false)) return 0;
  return (ref.watch(aiRequestsProvider).value ?? const []).where((request) => request.canDecide).length;
});
