import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/services/brokers_service.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:webview_flutter/webview_flutter.dart';

/// Shows the login of a broker, and answers the code it ends with. Empty when it was not finished.
typedef LogInAtBroker = Future<String?> Function(BuildContext context, Uri page, String state);

final logInAtBrokerProvider = Provider<LogInAtBroker>(
  (_) =>
      (context, page, state) => openForm<String>(context, BrokerLoginPage(page: page, state: state)),
);

/// The code in the address a broker sends people back to. An answer without the right state is from another login.
String? brokerCode(Uri address, String state) {
  final given = address.queryParameters;
  return given['state'] == state ? given['request_token'] ?? given['code'] : null;
}

/// The website of a broker, inside the app. The app sees none of what is typed there, only the address it ends at.
class BrokerLoginPage extends StatefulWidget {
  const BrokerLoginPage({required this.page, required this.state, super.key});

  final Uri page;
  final String state;

  @override
  State<BrokerLoginPage> createState() => _BrokerLoginPageState();
}

class _BrokerLoginPageState extends State<BrokerLoginPage> {
  late final _view = WebViewController();

  /// Of the site that is shown, so people see where they type their password.
  late String _host = widget.page.host;
  bool _isOver = false;

  @override
  void initState() {
    super.initState();
    unawaited(_start());
  }

  Future<void> _start() async {
    await _view.setJavaScriptMode(JavaScriptMode.unrestricted);
    await _view.setNavigationDelegate(
      NavigationDelegate(
        onNavigationRequest: (request) {
          if (request.isMainFrame && _ends(request.url)) return NavigationDecision.prevent;
          return Uri.tryParse(request.url)?.scheme == 'https' || !request.isMainFrame
              ? NavigationDecision.navigate
              : NavigationDecision.prevent;
        },
        // Android does not ask about every address first.
        onPageStarted: (url) {
          if (_ends(url) || !mounted) return;
          setState(() => _host = Uri.tryParse(url)?.host ?? _host);
        },
      ),
    );
    await _view.loadRequest(widget.page);
  }

  bool _ends(String url) {
    final address = Uri.tryParse(url);
    if (address == null || address.path != BrokersService.returnPath) return false;
    if (_isOver || !mounted) return true;
    _isOver = true;
    Navigator.of(context).pop(brokerCode(address, widget.state));
    return true;
  }

  @override
  void dispose() {
    // Nobody else who holds this phone should find the broker still open.
    unawaited(WebViewCookieManager().clearCookies());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(leading: const CloseButton(), title: BarTitle(_host)),
    body: SafeArea(top: false, child: WebViewWidget(controller: _view)),
  );
}
