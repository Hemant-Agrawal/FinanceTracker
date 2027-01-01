import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/people_service.dart';
import 'package:richebutler_api/api.dart';

final peopleServiceProvider = Provider.autoDispose((ref) => PeopleService(ref.watch(signedInProvider).api));

/// Spaces and groups that wait for a yes or no.
final invitationsProvider = FutureProvider.autoDispose((ref) => ref.watch(peopleServiceProvider).invitations());

final requestsProvider = FutureProvider.autoDispose((ref) => ref.watch(peopleServiceProvider).requests());

/// Whether an invite can be sent by email. The server only writes to strangers for an admin.
final canEmailProvider = FutureProvider.autoDispose(
  (ref) async =>
      ref.watch(signedInProvider).me.role == ServerRole.admin && await ref.watch(peopleServiceProvider).canEmail(),
);
