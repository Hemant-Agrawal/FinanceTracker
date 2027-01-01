import 'package:flutter/widgets.dart' show AppLifecycleListener;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:http/http.dart' as http;
import 'package:richebutler/api/api.dart';
import 'package:richebutler/api/home_address.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/api/server_address.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/services/auth_service.dart';
import 'package:richebutler/services/server_service.dart';
import 'package:richebutler_api/api.dart' show Me;

/// Replaced in tests, so nothing goes over a network there.
final httpProvider = Provider<http.Client Function()>((_) => newHttpClient);

/// Where someone stands between opening the app and seeing their money.
sealed class Session {
  const Session();
}

/// No server was chosen yet.
class NoServer extends Session {
  const NoServer();
}

/// There is a server to talk to.
sealed class Connected extends Session {
  const Connected(this.api);

  final Api api;

  ServerAddress get address => api.address;
}

class SignedOut extends Connected {
  const SignedOut(super.api, {this.hasEnded = false});

  /// Someone was signed in here, and the server has ended their session.
  final bool hasEnded;
}

/// The password was right, and a code from an authenticator app is needed too.
class NeedsCode extends Connected {
  const NeedsCode(super.api);
}

/// Still has the password an admin made. The server answers nothing else before that is changed.
class NeedsOwnPassword extends Connected {
  const NeedsOwnPassword(super.api);
}

class SignedIn extends Connected {
  const SignedIn(super.api, this.me);

  final Me me;
}

class SessionNotifier extends AsyncNotifier<Session> {
  AuthService _auth(Connected session) => AuthService(session.api);

  Connected get _connected => state.requireValue as Connected;

  @override
  Future<Session> build() async {
    final saved = await ref.read(storageProvider).readServer();
    if (saved == null) return const NoServer();
    final api = _open(saved.address, saved.cookies, saved.home);
    return saved.cookies.isEmpty ? SignedOut(api) : _whoIsHere(api);
  }

  Api _open(ServerAddress address, Map<String, String> cookies, [HomeAddress? home]) {
    final storage = ref.read(storageProvider);
    late final Api api;
    api = Api(
      address: address,
      cookies: cookies,
      home: home,
      http: ref.read(httpProvider)(),
      onCookies: (cookies) => storage.writeServer(address, cookies, home: api.route.home),
      onSignedOut: () {
        // Only the one in use. An answer that comes late must not sign out someone who just signed in.
        if (state.value case SignedIn(api: final current) when identical(current, api)) {
          state = AsyncData(SignedOut(api, hasEnded: true));
        }
      },
    );
    ref.onDispose(api.close);
    // While the app was away, the phone may have been carried into another network.
    final listener = AppLifecycleListener(onResume: api.route.recheck);
    ref.onDispose(listener.dispose);
    return api;
  }

  Future<Session> _whoIsHere(Api api) async {
    try {
      final me = await AuthService(api).me();
      return me.mustChangePassword ? NeedsOwnPassword(api) : SignedIn(api, me);
    } on RequestFailure catch (failure) {
      if (failure.isSignedOut) return SignedOut(api, hasEnded: true);
      rethrow;
    }
  }

  /// Finds the server behind a typed address and remembers it.
  Future<void> connect(String typed) async {
    final address = await ServerService(ref.read(httpProvider)).find(typed);
    await ref.read(storageProvider).writeServer(address, const {});
    state = AsyncData(SignedOut(_open(address, const {})));
  }

  Future<void> signIn(String email, String password) async {
    final session = _connected;
    final needsCode = await _auth(session).signIn(email, password);
    state = AsyncData(needsCode ? NeedsCode(session.api) : await _whoIsHere(session.api));
  }

  Future<void> sendCode(String code, {required bool isBackup, required bool trustDevice}) async {
    final session = _connected;
    await _auth(session).sendCode(code, isBackup: isBackup, trustDevice: trustDevice);
    state = AsyncData(await _whoIsHere(session.api));
  }

  /// For a login an admin made. Everything opens after that.
  Future<void> chooseOwnPassword(String given, String own) async {
    final session = _connected;
    await _auth(session).changePassword(given, own);
    state = AsyncData(await _whoIsHere(session.api));
  }

  /// Asks again who is here, after someone joined or left a space. The session stays the same, and so do the open pages.
  Future<void> refresh() async {
    final session = state.value;
    if (session is! SignedIn) return;
    final me = await _auth(session).me();
    // They may have signed out in the meantime.
    if (identical(state.value, session)) state = AsyncData(SignedIn(session.api, me));
  }

  /// Back from the second step or from a session that is not usable yet.
  void startOver() => state = AsyncData(SignedOut(_connected.api));

  /// The server ends the session first, so that nobody can go on with it. Only then is the person signed out here.
  Future<void> signOut() async {
    final session = _connected;
    await _auth(session).signOut();
    await ref.read(phoneFilesProvider).forgetOpened();
    state = AsyncData(SignedOut(session.api));
  }

  /// Uses a second address whenever the server answers there, which is in the home network.
  Future<void> addHome(String typed) async {
    final SignedIn(:api, :me) = state.requireValue as SignedIn;
    await _keepHome(api, await ServerService(ref.read(httpProvider)).findAtHome(typed, api, me.id));
  }

  Future<void> removeHome() => _keepHome(_connected.api, null);

  Future<void> _keepHome(Api api, HomeAddress? home) async {
    await ref.read(storageProvider).writeServer(api.address, api.cookies, home: home);
    api.route.home = home;
    if (home != null) await api.route.pick();
  }

  Future<void> forgetServer() async {
    await ref.read(storageProvider).forgetServer();
    state = const AsyncData(NoServer());
  }
}

final sessionProvider = AsyncNotifierProvider<SessionNotifier, Session>(SessionNotifier.new);

/// Everything about someone's money depends on this one, so nothing of it is left after they signed out.
class SignedInNotifier extends Notifier<SignedIn> {
  @override
  SignedIn build() => switch (ref.watch(sessionProvider).value) {
    final SignedIn session => session,
    // The pages that use it are about to go, and everything here goes with them.
    _ => stateOrNull ?? (throw StateError('Nobody is signed in')),
  };
}

final signedInProvider = NotifierProvider.autoDispose(SignedInNotifier.new);

/// The picture of whoever is signed in.
final ownPictureProvider = FutureProvider.autoDispose((ref) {
  final session = ref.watch(signedInProvider);
  return AuthService(session.api).picture(session.me.id);
});
