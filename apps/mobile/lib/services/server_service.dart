import 'package:http/http.dart' as http;
import 'package:richebutler/api/api.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/api/server_address.dart';

/// The typed text is no address.
class InvalidAddress implements Exception {
  const InvalidAddress();
}

/// The server works, but nobody has a login yet. The first one is made in a browser.
class NeedsSetup implements Exception {
  const NeedsSetup(this.address);

  final ServerAddress address;
}

class ServerService {
  const ServerService(this._newClient);

  final http.Client Function() _newClient;

  /// Asks the status route behind a typed address. Without http:// or https://, the encrypted one is tried first.
  Future<ServerAddress> find(String typed) async {
    final candidates = ServerAddress.candidates(typed);
    if (candidates.isEmpty) throw const InvalidAddress();
    RequestFailure? first;
    for (final address in candidates) {
      try {
        return await _check(address);
      } on RequestFailure catch (failure) {
        // Never fall back to plain http from a certificate that is wrong. Someone could be in between.
        if (failure.kind == FailureKind.certificate) rethrow;
        // An answer that is not understood says more than no answer.
        if (first == null || first.kind == FailureKind.unreachable) first = failure;
      }
    }
    throw first!;
  }

  Future<ServerAddress> _check(ServerAddress address, {bool mayMove = true}) async {
    final api = Api(address: address, http: _newClient());
    try {
      final status = await api.read(api.server.getServerStatus);
      if (status.needsSetup) throw NeedsSetup(address);
      return address;
    } on RequestFailure catch (failure) {
      // Many servers answer http only to say that they moved to https. Followed once, and never to plain http.
      final moved = ServerAddress.parse('${failure.movedTo ?? ''}');
      if (!mayMove || moved == null || !moved.isEncrypted) rethrow;
      return _check(moved, mayMove: false);
    } finally {
      api.close();
    }
  }
}
