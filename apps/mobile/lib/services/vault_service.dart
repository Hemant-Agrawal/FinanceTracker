import 'package:richebutler/api/api.dart';
import 'package:richebutler_api/api.dart';

/// Reads and changes saved cards and bank details. Nothing secret is kept in the app: it is asked for each time.
class VaultService {
  const VaultService(this._api);

  final Api _api;

  /// Without anything secret.
  Future<List<VaultItem>> items() => _api.read(_api.vault.listVault);

  Future<void> add(VaultInput item) => _api.read(() => _api.vault.addVaultItem(item));

  Future<void> update(String id, VaultInput item) => _api.call(() => _api.vault.updateVaultItem(id, item));

  Future<void> remove(String id) => _api.call(() => _api.vault.removeVaultItem(id));

  /// Everything in it. The server writes down every look.
  Future<VaultFields> reveal(String id) => _api.read(() => _api.vault.revealVaultItem(id));

  /// Whoever is left out can no longer see it.
  Future<void> share(String id, List<VaultShareInput> shares) =>
      _api.call(() => _api.vault.shareVaultItem(id, VaultSharesInput(shares: shares)));

  Future<List<VaultAccess>> access(String id) => _api.read(() => _api.vault.listVaultAccess(id));

  /// Everyone this person knows on the server.
  Future<List<Contact>> contacts() => _api.read(_api.spaces.listContacts);
}
