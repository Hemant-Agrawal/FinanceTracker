import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:richebutler/api/home_address.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/api/server_address.dart';

/// Where a request goes, and the Origin the server expects with it.
typedef Way = ({ServerAddress address, String origin});

/// Chooses between the address everywhere and the one in the home network.
///
/// Another computer can have the same address in another network. So the one at home is only used right after the
/// server there has shown that it is the right one. The name of the Wi-Fi would prove nothing, and a phone only tells
/// it to apps that may know where it is.
class ServerRoute extends ChangeNotifier {
  ServerRoute(this.main, {required this.ask, this._home, DateTime Function()? now}) : _now = now ?? DateTime.now;

  final ServerAddress main;

  /// Lets the server at home prove itself and returns its Origin. Throws a [RequestFailure] when it does not.
  final Future<String> Function(HomeAddress home) ask;
  final DateTime Function() _now;

  /// Short, because a phone can change its network at any moment, and nothing tells the app.
  static const _trustsFor = Duration(seconds: 10);
  static const _looksAgainAfter = Duration(minutes: 1);

  /// At home the answer takes a few milliseconds. Away from home, often nothing answers at all.
  static const _patience = Duration(milliseconds: 1500);

  HomeAddress? _home;
  HomeAddress? get home => _home;
  set home(HomeAddress? home) {
    _home = home;
    _homeOrigin = null;
    recheck();
    notifyListeners();
  }

  /// Empty while the main address is used.
  String? _homeOrigin;
  DateTime? _checkedAt;
  Future<void>? _check;

  /// Counts how often the network may have changed.
  int _round = 0;
  bool _isGone = false;

  bool get isAtHome => _homeOrigin != null;

  /// For the next request.
  Future<Way> pick() async {
    if (_home != null) {
      final age = switch (_checkedAt) {
        null => null,
        final checkedAt => _now().difference(checkedAt),
      };
      if (age == null || age.isNegative || (isAtHome && age >= _trustsFor)) {
        await _look();
      } else if (!isAtHome && age >= _looksAgainAfter) {
        // Nobody has to wait for this one.
        unawaited(_look());
      }
    }
    return switch ((_home, _homeOrigin)) {
      (final home?, final origin?) => (address: home.address, origin: origin),
      _ => (address: main, origin: main.origin),
    };
  }

  /// Forgets what was found, because the network may be another one now.
  void recheck() {
    _round++;
    _checkedAt = null;
    _check = null;
  }

  Future<void> _look() => _check ??= _askNow(_home!, _round);

  Future<void> _askNow(HomeAddress home, int round) async {
    String? origin;
    try {
      origin = await ask(home).timeout(_patience);
    } on RequestFailure {
      // In another network, or something else answers there.
    } on TimeoutException {
      // The same.
    }
    if (_isGone) return;
    // Found out in the network of before. Whoever waits for it needs to know about the one of now.
    if (round != _round) return _home == null ? null : _look();
    _checkedAt = _now();
    _check = null;
    if (_homeOrigin == origin) return;
    _homeOrigin = origin;
    notifyListeners();
  }

  @override
  void dispose() {
    _isGone = true;
    super.dispose();
  }
}
