import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/services/storage_service.dart';

final storageProvider = Provider((_) => StorageService());

/// How this device shows the app.
@immutable
class Look {
  const Look({this.theme = ThemeMode.dark, this.hidesAmounts = false});

  /// Dark is the default, as in the browser.
  final ThemeMode theme;
  final bool hidesAmounts;
}

class LookNotifier extends Notifier<Look> {
  /// Read before the first frame, so the app does not start in the wrong colours or show amounts for a moment.
  LookNotifier([this._first = const Look()]);

  final Look _first;

  static Future<Look> load(StorageService storage) async {
    final saved = await storage.readLook();
    return Look(
      theme: ThemeMode.values.asNameMap()[saved['theme']] ?? ThemeMode.dark,
      hidesAmounts: saved['hidesAmounts'] == true,
    );
  }

  @override
  Look build() => _first;

  void setTheme(ThemeMode theme) => _save(Look(theme: theme, hidesAmounts: state.hidesAmounts));

  void toggleAmounts() => _save(Look(theme: state.theme, hidesAmounts: !state.hidesAmounts));

  void _save(Look next) {
    state = next;
    ref.read(storageProvider).writeLook({'theme': next.theme.name, 'hidesAmounts': next.hidesAmounts}).ignore();
  }
}

final lookProvider = NotifierProvider<LookNotifier, Look>(LookNotifier.new);
