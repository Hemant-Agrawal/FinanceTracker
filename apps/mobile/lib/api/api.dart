import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'dart:typed_data';

import 'package:http/http.dart' as http;
import 'package:http/io_client.dart';
import 'package:richebutler/api/cookie_jar.dart';
import 'package:richebutler/api/home_address.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/api/server_address.dart';
import 'package:richebutler/api/server_route.dart';
import 'package:richebutler/api/session_client.dart';
import 'package:richebutler_api/api.dart';

http.Client newHttpClient() => IOClient(HttpClient()..connectionTimeout = const Duration(seconds: 8));

/// The generated client for one server, with the session of one person. Services ask it through [call].
class Api {
  Api({
    required ServerAddress address,
    required http.Client http,
    Map<String, String> cookies = const {},
    HomeAddress? home,
    Future<void> Function(Map<String, String> cookies)? onCookies,
    void Function()? onSignedOut,
  }) : this._(
         http,
         ServerRoute(address, home: home, ask: (home) => askHome(home, http)),
         // Cookies marked as secure also go to the address at home, which may have no encryption. The app said so when
         // the address was added, and the server there has shown that it is the right one.
         CookieJar(cookies, isEncrypted: address.isEncrypted),
         onCookies ?? (_) async {},
         onSignedOut,
       );

  Api._(
    http.Client http,
    this.route,
    this._cookies,
    Future<void> Function(Map<String, String> cookies) onCookies,
    this.onSignedOut,
  ) : _client = ApiClient(basePath: route.main.origin)
        ..client = SessionClient(route: route, cookies: _cookies, inner: http, onCookies: onCookies);

  /// Lets the server at home show that it knows the key, without sending it anything secret. Returns the Origin it
  /// expects. That is not always [home], because a server with a domain only takes changes from there.
  static Future<String> askHome(HomeAddress home, http.Client http) async {
    final random = Random.secure();
    final nonce = base64Url.encode([for (var i = 0; i < 24; i++) random.nextInt(256)]);
    final api = Api(address: home.address, http: http);
    try {
      final answer = await api.read(() => api.server.getHomeProof(home.userId, nonce));
      if (home.isProvenBy(answer.proof, nonce: nonce, origin: answer.origin)) return answer.origin;
      throw const RequestFailure(FailureKind.notUnderstood);
    } finally {
      api.route.dispose();
    }
  }

  final ServerRoute route;
  final CookieJar _cookies;

  /// The one that was typed first, which works everywhere.
  ServerAddress get address => route.main;
  Map<String, String> get cookies => _cookies.all;
  final ApiClient _client;

  /// Called when the server no longer knows the session.
  final void Function()? onSignedOut;

  late final server = ServerApi(_client);
  late final login = LoginApi(_client);
  late final spaces = SpacesApi(_client);
  late final accounts = AccountsApi(_client);
  late final transactions = TransactionsApi(_client);
  late final planning = PlanningApi(_client);
  late final wealth = WealthApi(_client);
  late final vault = VaultApi(_client);
  late final rewards = RewardsApi(_client);
  late final splitting = SplittingApi(_client);
  late final handover = HandoverApi(_client);
  late final insights = InsightsApi(_client);
  late final review = ReviewApi(_client);
  late final files = FilesApi(_client);
  late final imports = ImportsApi(_client);
  late final brokers = BrokersApi(_client);
  late final mail = MailApi(_client);
  late final person = PersonApi(_client);
  late final assistants = AssistantsApi(_client);

  /// Runs a request of the generated client. Whatever goes wrong comes out as a [RequestFailure]. The server also says
  /// 401 about a wrong code, which does not end a session: [isCode].
  Future<T> call<T>(Future<T> Function() request, {bool isCode = false}) async {
    try {
      return await request();
    } on ApiException catch (error) {
      final inner = error.innerException;
      if (inner is RequestFailure) throw inner;
      if (inner != null) throw const RequestFailure(FailureKind.notUnderstood);
      if (error.code == HttpStatus.unauthorized && !isCode) onSignedOut?.call();
      final message = _messageIn(error.message);
      throw RequestFailure(
        message == null ? FailureKind.notUnderstood : FailureKind.refused,
        status: error.code,
        message: message,
      );
    } on RequestFailure {
      rethrow;
      // An answer in another shape fails inside the generated code, also with errors that are no exceptions.
      // ignore: avoid_catches_without_on_clauses
    } catch (_) {
      throw const RequestFailure(FailureKind.notUnderstood);
    }
  }

  /// For requests that always have an answer.
  Future<T> read<T extends Object>(Future<T?> Function() request) =>
      call(() async => await request() ?? (throw const RequestFailure(FailureKind.notUnderstood)));

  /// For a file. The generated methods make text of it, so this takes the answer as it came.
  Future<Uint8List> bytes(Future<http.Response> Function() request) => call(() async {
    final answer = await request();
    if (answer.statusCode != HttpStatus.ok) throw ApiException(answer.statusCode, answer.body);
    return answer.bodyBytes;
  });

  static String? _messageIn(String? body) {
    try {
      final answer = jsonDecode(body ?? '');
      return answer is Map && answer['message'] is String ? answer['message'] as String : null;
    } on FormatException {
      return null;
    }
  }

  void close() {
    route.dispose();
    _client.client.close();
  }
}
