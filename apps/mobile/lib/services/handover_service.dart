import 'package:richebutler/api/api.dart';
import 'package:richebutler_api/api.dart';

/// What the family needs to know when something happens, and who may read it then.
class HandoverService {
  const HandoverService(this._api);

  final Api _api;

  Future<Handover> get() => _api.read(_api.handover.getHandover);

  /// Also says that all of it is still right.
  Future<void> savePlan(String letter, {required bool showAmounts}) =>
      _api.call(() => _api.handover.saveHandoverPlan(HandoverPlanInput(letter: letter, showAmounts: showAmounts)));

  Future<void> saveNote(HandoverNoteInput note) => _api.read(() => _api.handover.saveHandoverNote(note));

  Future<void> removeNote(String id) => _api.call(() => _api.handover.removeHandoverNote(id));

  Future<void> trust(String userId, int waitDays) =>
      _api.call(() => _api.handover.saveTrustee(userId, HandoverTrusteeInput(waitDays: waitDays)));

  Future<void> trustNoMore(String userId) => _api.call(() => _api.handover.removeTrustee(userId));

  /// Lets someone who asked read it now. A no also closes it again.
  Future<void> answer(String userId, {required bool allow}) =>
      _api.call(() => _api.handover.answerHandover(userId, HandoverAnswerInput(allow: allow)));

  Future<void> ask(String ownerId) => _api.call(() => _api.handover.askForHandover(ownerId));

  Future<void> takeBack(String ownerId) => _api.call(() => _api.handover.takeBackHandover(ownerId));

  /// What the trusted people would see.
  Future<HandoverContent> preview() => _api.read(_api.handover.previewHandover);

  /// Reads that of someone else. The server writes down every look.
  Future<HandoverContent> read(String ownerId) => _api.read(() => _api.handover.readHandover(ownerId));
}
