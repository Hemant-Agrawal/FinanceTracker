import 'package:flutter/foundation.dart' show LicenseEntryWithLineBreaks, LicenseRegistry;
import 'package:flutter/services.dart' show rootBundle;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/app.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  LicenseRegistry.addLicense(() async* {
    yield LicenseEntryWithLineBreaks(const ['Anek'], await rootBundle.loadString('assets/fonts/OFL.txt'));
    yield LicenseEntryWithLineBreaks(const ['PDF.js'], await rootBundle.loadString('assets/reader/LICENSE-pdfjs.txt'));
  });
  final container = ProviderContainer();
  final storage = container.read(storageProvider);
  await storage.clearAfterInstall();
  final look = await LookNotifier.load(storage);
  await container.read(phoneFilesProvider).forgetOpened();
  container.dispose();
  runApp(richeButler(look: look));
}
