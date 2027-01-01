import 'package:flutter/services.dart' show PlatformException;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

/// Opens a page in the browser of the phone. Answers whether it could.
typedef OpenLink = Future<bool> Function(Uri address);

final openLinkProvider = Provider<OpenLink>(
  (_) => (address) async {
    try {
      return await launchUrl(address, mode: LaunchMode.externalApplication);
    } on PlatformException {
      return false;
    }
  },
);
