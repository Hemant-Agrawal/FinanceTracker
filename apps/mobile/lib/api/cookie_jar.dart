/// The cookies of one server. They are the session, so they are kept in secure storage and never logged.
class CookieJar {
  CookieJar(Map<String, String> saved, {required this.isEncrypted}) : _cookies = {...saved};

  final Map<String, String> _cookies;

  /// Whether the address is https. Cookies marked as secure are not taken or sent without it.
  final bool isEncrypted;

  Map<String, String> get all => Map.unmodifiable(_cookies);

  String? get header =>
      _cookies.isEmpty ? null : _cookies.entries.map((cookie) => '${cookie.key}=${cookie.value}').join('; ');

  /// Takes over what the server set or removed. Says whether anything changed. How long a session lasts is decided by
  /// the server, which refuses an old one.
  bool take(Iterable<String> setCookies, {DateTime? now}) {
    var changed = false;
    for (final line in setCookies) {
      final [pair, ...rest] = line.split(';');
      final at = pair.indexOf('=');
      if (at < 1) continue;
      final name = pair.substring(0, at).trim();
      final value = pair.substring(at + 1).trim();
      final attributes = {
        for (final part in rest)
          part.split('=').first.trim().toLowerCase(): part.contains('=')
              ? part.substring(part.indexOf('=') + 1).trim()
              : '',
      };
      if (attributes.containsKey('secure') && !isEncrypted) continue;
      final age = int.tryParse(attributes['max-age'] ?? '');
      if (value.isEmpty || (age != null && age <= 0)) {
        changed = _cookies.remove(name) != null || changed;
      } else if (_cookies[name] != value) {
        _cookies[name] = value;
        changed = true;
      }
    }
    return changed;
  }
}
