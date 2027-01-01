import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:http/http.dart' show MultipartFile;
import 'package:richebutler/api/api.dart';
import 'package:richebutler/services/history_filter.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

/// Someone's own profile, notifications, history and data.
class PersonService {
  const PersonService(this._api);

  final Api _api;

  static const historySize = 50;
  static const notificationSize = 20;

  Future<void> saveProfile({required String name, required String? country, required String currency}) =>
      _api.call(() => _api.person.saveProfile(ProfileInput(name: name, country: country, currency: currency)));

  Future<void> setPicture(PhoneFile file) async {
    final square = await squareOf(file.bytes);
    await _api.call(() => _api.person.setPicture(MultipartFile.fromBytes('file', square)));
  }

  Future<void> removePicture() => _api.call(_api.person.removePicture);

  /// How many notifications were not read.
  Future<int> unread() async => (await _api.read(_api.person.countUnread)).count;

  Future<NotificationPage> notifications({required bool unreadOnly, required int count}) =>
      _api.read(() => _api.person.listNotifications(unread: unreadOnly, page: 1, pageSize: count));

  Future<void> markNotification(String id, {required bool isRead}) =>
      _api.call(() => _api.person.markNotification(id, ReadInput(read: isRead)));

  Future<void> readAll() => _api.call(_api.person.readAllNotifications);

  Future<void> mute(Set<NotificationCategory> muted) =>
      _api.call(() => _api.person.muteNotifications(MutedInput(muted: muted.toList())));

  Future<void> setReminders(ReminderInput reminders) => _api.call(() => _api.person.setReminders(reminders));

  /// Newest first, read on from the line with the number [before].
  Future<HistoryPage> history(HistoryFilter filter, {int? before}) {
    // Days begin at midnight here, not where the server is.
    String? start(Day? day) => day == null ? null : DateTime.parse(day.value).toUtc().toIso8601String();
    final search = filter.search.trim();
    return _api.read(
      () => _api.person.listChanges(
        pageSize: historySize,
        before: before,
        search: search.isEmpty ? null : search,
        searchActions: search.isEmpty || filter.searchActions.isEmpty ? null : filter.searchActions,
        area: filter.areas.isEmpty ? null : filter.areas,
        via: filter.byAi ? ChangedVia.ai : null,
        from: start(filter.period.from),
        until: start(filter.period.to?.plus(1)),
        space: filter.spaceId,
        subject: filter.subject,
        entries: filter.withEntries ? true : null,
      ),
    );
  }

  /// A table of all transactions.
  Future<PhoneFile> transactionsFile() async =>
      PhoneFile('transactions-${Day.today().value}.csv', await _api.bytes(_api.person.exportTransactionsWithHttpInfo));

  Future<PhoneFile> everythingFile() async {
    final today = Day.today().value;
    return PhoneFile(
      'richebutler-$today.json',
      await _api.bytes(() => _api.person.exportEverythingWithHttpInfo(today)),
    );
  }
}

/// The middle of a picture, small enough to send and to show everywhere.
Future<Uint8List> squareOf(Uint8List picture, {int side = 256}) async {
  final codec = await ui.instantiateImageCodec(picture);
  final image = (await codec.getNextFrame()).image;
  final shortest = (image.width < image.height ? image.width : image.height).toDouble();
  final recorder = ui.PictureRecorder();
  ui.Canvas(recorder).drawImageRect(
    image,
    ui.Rect.fromLTWH((image.width - shortest) / 2, (image.height - shortest) / 2, shortest, shortest),
    ui.Rect.fromLTWH(0, 0, side.toDouble(), side.toDouble()),
    ui.Paint()..filterQuality = ui.FilterQuality.medium,
  );
  final drawn = recorder.endRecording();
  final small = await drawn.toImage(side, side);
  final bytes = await small.toByteData(format: ui.ImageByteFormat.png);
  for (final item in [image, small]) {
    item.dispose();
  }
  drawn.dispose();
  codec.dispose();
  return bytes!.buffer.asUint8List();
}
