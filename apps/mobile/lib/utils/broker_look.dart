import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler_api/api.dart' show Broker;

enum BrokerAccess {
  /// They log in at the broker each time.
  login,

  /// They allow it there, once a day.
  approve,

  /// They copy a token from there.
  token,
}

/// What is different from one broker to the next. Empty for one that only a newer server knows.
({String name, Uri site, BrokerAccess access, String steps})? brokerLook(Texts texts, Broker broker) =>
    switch (broker) {
      Broker.zerodha => (
        name: 'Zerodha',
        site: Uri.parse('https://developers.kite.trade'),
        access: BrokerAccess.login,
        steps: texts.zerodhaSteps,
      ),
      Broker.upstox => (
        name: 'Upstox',
        site: Uri.parse('https://account.upstox.com/developer/apps'),
        access: BrokerAccess.login,
        steps: texts.upstoxSteps,
      ),
      Broker.groww => (
        name: 'Groww',
        site: Uri.parse('https://groww.in/trade-api/api-keys'),
        access: BrokerAccess.approve,
        steps: texts.growwSteps,
      ),
      Broker.indmoney => (
        name: 'INDmoney',
        site: Uri.parse('https://www.indstocks.com/app/api-trading/access-tokens'),
        access: BrokerAccess.token,
        steps: texts.indmoneySteps,
      ),
      _ => null,
    };
