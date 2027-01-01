import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:richebutler/services/mail_service.dart';

void main() {
  test('takes the answer of Google that belongs to this try, and leaves others alone', () async {
    final free = await ServerSocket.bind(InternetAddress.loopbackIPv4, 0);
    final port = free.port;
    await free.close();
    final page = Uri.https('accounts.google.com', '/auth', {
      'state': 'mine',
      'redirect_uri': 'http://127.0.0.1:$port/',
    });
    final got = <String>[];
    final waiting = await GoogleAnswer.wait(page, thanks: 'You can go back.', onAnswer: got.add);
    final other = await http.get(Uri.parse('http://127.0.0.1:$port/?state=other&code=bad'));
    expect(other.statusCode, 404);
    expect(got, isEmpty);
    final answer = await http.get(Uri.parse('http://127.0.0.1:$port/?state=mine&code=a%2Fb'));
    expect(answer.body, 'You can go back.');
    expect(got, ['http://127.0.0.1:$port/?state=mine&code=a%2Fb']);
    expect(
      await GoogleAnswer.wait(page, thanks: '', onAnswer: got.add),
      isNull,
      reason: 'the place is taken',
    );
    await waiting!.close();
  });
}
