/// Where a RicheButler server answers: only scheme, host and port, because it always stands at the root.
class ServerAddress {
  const ServerAddress._(this.origin);

  /// Such as https://money.example.com or http://192.168.1.20:7227. Sent as the Origin of every change.
  final String origin;

  bool get isEncrypted => origin.startsWith('https:');

  Uri get uri => Uri.parse(origin);

  /// Null when it is no usable address. Everything after the host is left out, as in a copied link.
  static ServerAddress? parse(String text) {
    final uri = Uri.tryParse(text.trim());
    if (uri == null || !(uri.isScheme('http') || uri.isScheme('https'))) return null;
    if (uri.host.isEmpty || uri.userInfo.isNotEmpty || uri.port < 1 || uri.port > 65535) return null;
    return ServerAddress._(uri.origin);
  }

  /// What a typed address can mean, best first. Without a scheme, the encrypted one is tried before plain http.
  static List<ServerAddress> candidates(String text) {
    final typed = text.trim();
    if (typed.isEmpty || typed.contains(RegExp(r'\s'))) return const [];
    final texts = typed.contains('://') ? [typed] : ['https://$typed', 'http://$typed'];
    return texts.map(parse).nonNulls.toList();
  }

  @override
  bool operator ==(Object other) => other is ServerAddress && other.origin == origin;

  @override
  int get hashCode => origin.hashCode;

  @override
  String toString() => origin;
}
