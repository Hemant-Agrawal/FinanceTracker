import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' show Rect;

import 'package:file_selector/file_selector.dart';
import 'package:flutter/foundation.dart' show immutable;
import 'package:flutter/services.dart' show PlatformException;
import 'package:image_picker/image_picker.dart';
import 'package:open_filex/open_filex.dart';
import 'package:path_provider/path_provider.dart';
import 'package:richebutler/services/photo_details.dart';
import 'package:share_plus/share_plus.dart' show ShareParams, SharePlus;

/// A file that was chosen on the phone.
@immutable
class PhoneFile {
  const PhoneFile(this.name, this.bytes);

  final String name;
  final Uint8List bytes;

  /// A picture is told by how it starts, because a name can say anything. Empty for everything else.
  String get type {
    bool has(int at, String letters) =>
        bytes.length >= at + letters.length && String.fromCharCodes(bytes, at, at + letters.length) == letters;
    if (has(0, '\u00ff\u00d8\u00ff')) return 'image/jpeg';
    if (has(1, 'PNG')) return 'image/png';
    if (has(8, 'WEBP')) return 'image/webp';
    if (has(4, 'ftyphei') || has(4, 'ftypmif1') || has(4, 'ftyphev')) return 'image/heic';
    return '';
  }

  bool get isPicture => type.isNotEmpty;
}

enum PhoneFileProblem {
  /// The phone said no, such as to the use of the camera.
  refused,

  /// A kind of picture that cannot be used.
  notReadable,

  /// Nothing on the phone opens this kind of file.
  noApp,
}

class PhoneFileFailure implements Exception {
  const PhoneFileFailure(this.problem);

  final PhoneFileProblem problem;
}

/// The camera, the photos and the files of the phone. All of it is asked for through the phone's own pages, so the app
/// only ever sees what someone chose.
class PhoneFiles {
  const PhoneFiles();

  /// Small print stays readable, and a photo of 8 MB becomes one of about 400 KB. The same as in the browser.
  static const _longest = 2000.0;
  static const _quality = 82;

  /// Empty when nothing was chosen.
  Future<PhoneFile?> takePhoto() => _photo(ImageSource.camera);

  Future<PhoneFile?> choosePhoto() => _photo(ImageSource.gallery);

  Future<PhoneFile?> _photo(ImageSource source) async {
    final XFile? photo;
    try {
      photo = await ImagePicker().pickImage(
        source: source,
        maxWidth: _longest,
        maxHeight: _longest,
        imageQuality: _quality,
        // Or the phone would ask for all photos.
        requestFullMetadata: false,
      );
    } on PlatformException {
      throw const PhoneFileFailure(PhoneFileProblem.refused);
    }
    if (photo == null) return null;
    final bytes = withoutDetails(await photo.readAsBytes());
    if (bytes == null) throw const PhoneFileFailure(PhoneFileProblem.notReadable);
    await _forget(photo);
    return PhoneFile(photo.name, bytes);
  }

  Future<PhoneFile?> choosePdf() => _choose(
    const XTypeGroup(
      label: 'PDF',
      extensions: ['pdf'],
      mimeTypes: ['application/pdf'],
      uniformTypeIdentifiers: ['com.adobe.pdf'],
    ),
  );

  /// What banks offer: a PDF, or a table as CSV or Excel. And a picture of one.
  Future<PhoneFile?> chooseStatement() => _choose(
    const XTypeGroup(
      label: 'PDF, CSV, Excel',
      extensions: ['pdf', 'csv', 'txt', 'tsv', 'xls', 'xlsx', 'jpg', 'jpeg', 'png', 'webp'],
      mimeTypes: [
        'application/pdf',
        'text/*',
        'application/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        // What some apps call every file.
        'application/octet-stream',
        'image/*',
      ],
      uniformTypeIdentifiers: [
        'com.adobe.pdf',
        'public.text',
        'com.microsoft.excel.xls',
        'org.openxmlformats.spreadsheetml.sheet',
        'public.image',
      ],
    ),
  );

  Future<PhoneFile?> _choose(XTypeGroup kind) async {
    final file = await openFile(acceptedTypeGroups: [kind]);
    if (file == null) return null;
    final chosen = PhoneFile(file.name, await file.readAsBytes());
    await _forget(file);
    return chosen;
  }

  /// The phone hands over a copy. It is not needed once it was read.
  static Future<void> _forget(XFile file) async {
    try {
      final own = (await getTemporaryDirectory()).parent.path;
      if (file.path.startsWith(own)) await File(file.path).delete();
    } on FileSystemException {
      // The phone clears its own copies later.
      return;
    }
  }

  static Future<Directory> _opened() async => Directory('${(await getTemporaryDirectory()).path}/opened');

  /// For another app. The copy stays only until the next one, or the next start.
  Future<File> _copyOf(PhoneFile file) async {
    await forgetOpened();
    final folder = await (await _opened()).create(recursive: true);
    final copy = File('${folder.path}/${file.name.replaceAll(RegExp(r'[/\\\x00-\x1f]'), ' ')}');
    return copy.writeAsBytes(file.bytes, flush: true);
  }

  /// Lets someone choose where a file goes, such as to the files of the phone or to another computer. The page comes out
  /// of [from] on a tablet.
  Future<void> share(PhoneFile file, {Rect? from}) async {
    final copy = await _copyOf(file);
    await SharePlus.instance.share(ShareParams(files: [XFile(copy.path)], sharePositionOrigin: from));
  }

  /// Shows a file in another app.
  Future<void> open(PhoneFile file) async {
    final copy = await _copyOf(file);
    final result = await OpenFilex.open(copy.path);
    if (result.type != ResultType.done) throw const PhoneFileFailure(PhoneFileProblem.noApp);
  }

  Future<void> forgetOpened() async {
    final folder = await _opened();
    // Statements are private, so none may stay on the phone.
    if (folder.existsSync()) await folder.delete(recursive: true);
  }
}
