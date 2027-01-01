import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/review_service.dart';

final reviewServiceProvider = Provider.autoDispose((ref) => ReviewService(ref.watch(signedInProvider).api));

/// How much waits for a look.
final reviewCountProvider = FutureProvider.autoDispose((ref) => ref.watch(reviewServiceProvider).count());

/// Transactions the app was not sure about.
final unsureProvider = FutureProvider.autoDispose((ref) => ref.watch(reviewServiceProvider).transactions());

/// Payments from bank messages and mail that are not added yet.
final waitingMessagesProvider = FutureProvider.autoDispose((ref) => ref.watch(reviewServiceProvider).messages());
