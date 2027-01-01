/// Of the app. It has nothing to do with the version of the server. The same as in pubspec.yaml, which a test checks.
const appVersion = '0.2.0';

/// Older servers leave out something the app needs. Raise it when that changes, see docs/PLAN.md under Mobile app.
const oldestServer = '0.3.10';

/// Whether a server is too old for the app. One that says something else than a version gets the benefit of the doubt.
bool isTooOld(String server) {
  final numbers = _numbers(server);
  final oldest = _numbers(oldestServer)!;
  if (numbers == null) return false;
  for (final (index, number) in numbers.indexed) {
    if (number != oldest[index]) return number < oldest[index];
  }
  return false;
}

List<int>? _numbers(String version) => switch (RegExp(r'^(\d+)\.(\d+)\.(\d+)').firstMatch(version)) {
  final match? => [for (var group = 1; group <= 3; group++) int.parse(match[group]!)],
  _ => null,
};
