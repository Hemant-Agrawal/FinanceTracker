import 'package:richebutler/api/api.dart';
import 'package:richebutler_api/api.dart';

/// Brokers that someone reads their own shares from.
class BrokersService {
  const BrokersService(this._api);

  final Api _api;

  /// The page a broker sends people back to. It has to be entered there in exactly this form.
  String get returnAddress => '${_api.address.origin}$returnPath';
  static const returnPath = '/investments/brokers';

  Future<List<BrokerConnection>> list() => _api.read(_api.brokers.listBrokers);

  Future<void> connect(BrokerInput input) => _api.call(() => _api.brokers.connectBroker(input));

  Future<void> disconnect(String id) => _api.call(() => _api.brokers.disconnectBroker(id));

  /// Where to log in. The broker repeats [state], which shows that an answer belongs to this login.
  Future<Uri> login(String id, String state) async =>
      Uri.parse((await _api.read(() => _api.brokers.startBrokerLogin(id, BrokerLoginInput(state: state)))).url);

  /// [pass] is the code of a login, or a token. One broker needs none.
  Future<BrokerReading> read(String id, {String? pass}) =>
      _api.read(() => _api.brokers.readBroker(id, BrokerReadInput(pass: pass)));

  Future<DematPreview> preview(String id, BrokerReading reading) =>
      _api.read(() => _api.brokers.previewBroker(id, _input(reading)));

  Future<DematResult> save(String id, BrokerReading reading) =>
      _api.read(() => _api.brokers.importBroker(id, _input(reading)));

  static BrokerCountInput _input(BrokerReading reading) => BrokerCountInput(
    date: reading.date,
    holdings: [
      for (final BrokerHolding(:isin, :symbol, :units, :cost, :price) in reading.holdings)
        BrokerHoldingInput(isin: isin, symbol: symbol, units: units, cost: cost, price: price),
    ],
    leftOut: reading.leftOut,
  );
}
