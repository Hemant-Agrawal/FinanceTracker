import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:http/io_client.dart';
import 'package:richebutler/api/cookie_jar.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/api/server_address.dart';
import 'package:richebutler/api/session_client.dart';
import 'package:richebutler_api/api.dart';

http.Client newHttpClient() => IOClient(HttpClient()..connectionTimeout = const Duration(seconds: 8));

/// The generated client for one server, with the session of one person. Services ask it through [call].
class Api {
  Api({
    required this.address,
    required http.Client http,
    Map<String, String> cookies = const {},
    Future<void> Function(Map<String, String> cookies)? onCookies,
    this.onSignedOut,
  }) : _client = ApiClient(basePath: address.origin)
         ..client = SessionClient(
           address: address,
           cookies: CookieJar(cookies, isEncrypted: address.isEncrypted),
           inner: http,
           onCookies: onCookies ?? (_) async {},
         );

  final ServerAddress address;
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

  /// Runs a request of the generated client. Whatever goes wrong comes out as a [RequestFailure].
  Future<T> call<T>(Future<T> Function() request) async {
    try {
      return await request();
    } on ApiException catch (error) {
      final inner = error.innerException;
      if (inner is RequestFailure) throw inner;
      if (inner != null) throw const RequestFailure(FailureKind.notUnderstood);
      if (error.code == HttpStatus.unauthorized) onSignedOut?.call();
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

  static String? _messageIn(String? body) {
    try {
      final answer = jsonDecode(body ?? '');
      return answer is Map && answer['message'] is String ? answer['message'] as String : null;
    } on FormatException {
      return null;
    }
  }

  void close() => _client.client.close();
}
