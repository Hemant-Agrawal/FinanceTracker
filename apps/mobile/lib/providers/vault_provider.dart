import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/vault_service.dart';
import 'package:richebutler_api/api.dart';

final vaultServiceProvider = Provider.autoDispose((ref) => VaultService(ref.watch(signedInProvider).api));

/// Whether cards and bank details can be saved on this server.
final hasVaultProvider = Provider.autoDispose((ref) => ref.watch(signedInProvider).me.features['vault'] ?? false);

/// Saved cards and bank details, own ones and those others share. Nothing secret is in it.
final vaultProvider = FutureProvider.autoDispose<List<VaultItem>>(
  (ref) async => ref.watch(hasVaultProvider) ? ref.watch(vaultServiceProvider).items() : const [],
);

/// Who looked at one of them.
final vaultAccessProvider = FutureProvider.autoDispose.family(
  (ref, String id) => ref.watch(vaultServiceProvider).access(id),
);

final contactsProvider = FutureProvider.autoDispose((ref) => ref.watch(vaultServiceProvider).contacts());
