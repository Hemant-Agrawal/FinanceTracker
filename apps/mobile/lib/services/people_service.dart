import 'package:richebutler/api/api.dart';
import 'package:richebutler_api/api.dart';

/// What is needed to join with a link. Only what comes after # matters, so a link never leads to another server.
/// Nothing when it is not a whole link.
String? tokenIn(String typed) {
  final token = typed.trim().split('#').last;
  return RegExp(r'^[\w-]{20,200}$').hasMatch(token) ? token : null;
}

/// Family spaces, and the people someone knows on the server.
class PeopleService {
  const PeopleService(this._api);

  final Api _api;

  Future<List<Invitation>> invitations() => _api.read(_api.spaces.listInvitations);

  Future<void> answerInvitation(String id, {required bool accept}) =>
      _api.call(() => _api.spaces.answerInvitation(id, AnswerInput(accept: accept)));

  /// Who wants to connect, and whom this person asked.
  Future<List<ConnectionRequest>> requests() => _api.read(_api.spaces.listConnectionRequests);

  Future<void> answerRequest(String id, {required bool accept}) =>
      _api.call(() => _api.spaces.answerConnection(id, AnswerInput(accept: accept)));

  Future<void> takeBack(String id) => _api.call(() => _api.spaces.takeBackConnection(id));

  Future<void> connect(String email) => _api.call(() => _api.spaces.askToConnect(ConnectInput(email: email)));

  Future<void> disconnect(String userId) => _api.call(() => _api.spaces.disconnect(userId));

  /// What a link is for, without using it.
  Future<LinkInfo> look(String token) => _api.read(() => _api.spaces.checkLink(TokenInput(token: token)));

  Future<void> join(String token) => _api.call(() => _api.spaces.acceptInvite(TokenInput(token: token)));

  Future<void> addFamily(String name, {required List<String> userIds, required SpaceRole role}) => _api.call(
    () => _api.spaces.addSpace(
      NewSpaceInput(
        name: name,
        members: [for (final userId in userIds) NewMemberInput(userId: userId, role: role)],
      ),
    ),
  );

  Future<void> setRole(String spaceId, String userId, SpaceRole role) =>
      _api.call(() => _api.spaces.changeMemberRole(spaceId, userId, RoleInput(role: role)));

  /// Also how someone leaves.
  Future<void> removeMember(String spaceId, String userId) =>
      _api.call(() => _api.spaces.removeMember(spaceId, userId));

  /// Someone known gets it in the app.
  Future<void> invite(String spaceId, String userId, SpaceRole role) =>
      _api.call(() => _api.spaces.inviteContact(ContactInviteInput(spaceId: spaceId, role: role, userId: userId)));

  /// For anyone else there is a link, which the server can also send by email.
  Future<CreatedLink> link(String spaceId, SpaceRole role, {String? email}) => _api.read(
    () => _api.spaces.addInvite(
      InviteInput(
        target: InviteTarget(spaceId: spaceId, role: role),
        email: email,
      ),
    ),
  );

  Future<bool> canEmail() async => (await _api.read(_api.server.getServerStatus)).emailReady;
}
