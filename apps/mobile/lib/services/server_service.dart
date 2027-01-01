import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:richebutler/api/api.dart';
import 'package:richebutler/api/home_address.dart';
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

/// Why an address cannot be used in the home network.
enum HomeProblem {
  /// The server is too old to show who it is.
  serverTooOld,

  /// It is the address the app uses everywhere.
  sameAddress,

  /// The server was reached, but over the internet or a proxy.
  notAtHome,

  /// Something answers, but not this server.
  otherServer,
}

class HomeRefused implements Exception {
  const HomeRefused(this.problem);

  final HomeProblem problem;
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

  /// Finds the server of [api] behind an address in the home network. It has to answer there now.
  Future<HomeAddress> findAtHome(String typed, Api api, String userId) async {
    final candidates = ServerAddress.candidates(typed);
    if (candidates.isEmpty) throw const InvalidAddress();
    if (candidates.contains(api.address)) throw const HomeRefused(HomeProblem.sameAddress);
    final String key;
    try {
      key = (await api.read(api.server.getHomeKey)).key;
    } on RequestFailure catch (failure) {
      throw failure.status == 404 ? const HomeRefused(HomeProblem.serverTooOld) : failure;
    }
    final http = _newClient();
    Exception? first;
    try {
      for (final address in candidates) {
        final home = HomeAddress(address: address, userId: userId, key: key);
        try {
          await Api.askHome(home, http);
          return home;
        } on RequestFailure catch (failure) {
          switch (failure.kind) {
            case FailureKind.certificate:
              rethrow;
            case FailureKind.unreachable:
              first ??= failure;
            case FailureKind.refused when failure.status == 403:
              throw const HomeRefused(HomeProblem.notAtHome);
            case FailureKind.refused || FailureKind.notUnderstood:
              first = const HomeRefused(HomeProblem.otherServer);
          }
        }
      }
    } finally {
      http.close();
    }
    throw first!;
  }

  Future<ServerAddress> _check(ServerAddress address, {bool mayMove = true}) async {
    final api = Api(address: address, http: _newClient());
    try {
      final answer = await api.call(api.server.getServerStatusWithHttpInfo);
      if (_needsSetup(answer)) throw NeedsSetup(address);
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

  /// Only looks at the one thing it needs. The generated client refuses an older server that leaves out a newer field.
  static bool _needsSetup(http.Response answer) {
    try {
      if (jsonDecode(answer.body) case {'needsSetup': final bool needsSetup} when answer.statusCode == 200) {
        return needsSetup;
      }
    } on FormatException {
      // Said below.
    }
    throw const RequestFailure(FailureKind.notUnderstood);
  }
}
