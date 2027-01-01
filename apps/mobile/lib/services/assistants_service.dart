import 'package:richebutler/api/api.dart';
import 'package:richebutler_api/api.dart';

/// AI assistants and the changes they ask for, and the keys of someone's own programs.
class AssistantsService {
  const AssistantsService(this._api);

  final Api _api;

  Future<List<AiConnection>> connections() => _api.read(_api.assistants.listAssistants);

  /// The access key is answered only this once.
  Future<NewAiConnection> connect({required String name, required AiAccess access, required List<String> spaceIds}) =>
      _api.read(
        () => _api.assistants.connectAssistant(AiConnectionInput(name: name, access: access, spaceIds: spaceIds)),
      );

  Future<void> disconnect(String id) => _api.call(() => _api.assistants.disconnectAssistant(id));

  /// Of the last 30 days, and everything that still waits.
  Future<List<AiRequest>> requests() => _api.read(_api.assistants.listAiRequests);

  Future<void> decide(String id, {required bool isApproved}) =>
      _api.call(() => _api.assistants.decideAiRequest(id, DecisionInput(approve: isApproved)));

  Future<void> undo(String id) => _api.call(() => _api.assistants.undoAiRequest(id));

  Future<List<ApiKey>> keys() => _api.read(_api.assistants.listApiKeys);

  /// The key is answered only this once.
  Future<NewApiKey> addKey({required String name, required ApiAccess access, required List<String> spaceIds}) =>
      _api.read(() => _api.assistants.addApiKey(ApiKeyInput(name: name, access: access, spaceIds: spaceIds)));

  Future<void> removeKey(String id) => _api.call(() => _api.assistants.removeApiKey(id));
}
