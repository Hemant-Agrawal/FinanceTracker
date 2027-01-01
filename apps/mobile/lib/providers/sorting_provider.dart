import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/sorting_service.dart';

final sortingServiceProvider = Provider.autoDispose((ref) => SortingService(ref.watch(signedInProvider).api));

/// What always goes into the same category.
final rulesProvider = FutureProvider.autoDispose((ref) => ref.watch(sortingServiceProvider).rules());

/// Phones that pass on the messages of a bank.
final messagePhonesProvider = FutureProvider.autoDispose((ref) => ref.watch(sortingServiceProvider).phones());
