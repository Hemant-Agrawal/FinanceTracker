enum FailureKind {
  /// No answer: no network, a wrong address, or a server that is off.
  unreachable,

  /// The device does not trust the certificate of the server.
  certificate,

  /// Something answered, but not in the way RicheButler does.
  notUnderstood,

  /// The server said no. [RequestFailure.message] is what it said.
  refused,
}

/// The only error that leaves the api folder.
class RequestFailure implements Exception {
  const RequestFailure(this.kind, {this.status = 0, this.message, this.movedTo});

  final FailureKind kind;
  final int status;

  /// Written by the server for people, so it can be shown as it is.
  final String? message;

  /// Where the server says it lives instead.
  final Uri? movedTo;

  bool get isSignedOut => status == 401;

  @override
  String toString() => 'RequestFailure(${kind.name}, $status)';
}
