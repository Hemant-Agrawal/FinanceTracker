import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/brokers_service.dart';

final brokersServiceProvider = Provider.autoDispose((ref) => BrokersService(ref.watch(signedInProvider).api));

final brokersProvider = FutureProvider.autoDispose((ref) => ref.watch(brokersServiceProvider).list());
