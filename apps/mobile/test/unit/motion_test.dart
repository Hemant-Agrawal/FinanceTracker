import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/motion.dart';
import 'package:richebutler/widgets/parts.dart';

Widget _app(Widget child, {bool isCalm = false}) => MaterialApp(
  theme: darkTheme,
  localizationsDelegates: Texts.localizationsDelegates,
  home: Builder(
    builder: (context) => MediaQuery(
      data: MediaQuery.of(context).copyWith(disableAnimations: isCalm),
      child: Scaffold(body: child),
    ),
  ),
);

Widget _page(List<Widget> parts) => Cascade(child: ListView(children: arriving(parts)));

double _left(WidgetTester tester, String text) => tester.getTopLeft(find.text(text)).dx;

void main() {
  testWidgets('the parts of a page slide in one after the other', (tester) async {
    await tester.pumpWidget(_app(_page(const [Text('first'), Text('second')])));
    await tester.pump(const Duration(milliseconds: 100));
    expect(_left(tester, 'first'), greaterThan(0));
    expect(_left(tester, 'second'), greaterThan(_left(tester, 'first')));
    await tester.pumpAndSettle();
    expect([_left(tester, 'first'), _left(tester, 'second')], [0, 0]);
  });

  testWidgets('nothing moves when the phone asks for less motion', (tester) async {
    await tester.pumpWidget(_app(_page(const [Text('first'), Skeleton(height: 120)]), isCalm: true));
    expect(_left(tester, 'first'), 0);
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('what was loading slides in when it comes', (tester) async {
    await tester.pumpWidget(_app(_page(const [Skeleton(height: 120)])));
    await tester.pump(const Duration(seconds: 2));
    expect(tester.hasRunningAnimations, isTrue);
    await tester.pumpWidget(_app(_page(const [Text('loaded')])));
    expect(_left(tester, 'loaded'), greaterThan(0));
    await tester.pumpAndSettle();
    expect(_left(tester, 'loaded'), 0);
  });

  testWidgets('a skeleton of any height keeps its shapes inside', (tester) async {
    for (final height in <double>[48, 72, 120, 400]) {
      await tester.pumpWidget(
        _app(
          Align(
            alignment: Alignment.topLeft,
            child: Skeleton(height: height),
          ),
        ),
      );
      expect(tester.takeException(), isNull);
      expect(tester.getSize(find.byType(Skeleton)).height, height);
    }
  });

  testWidgets('a touch gives a light tick', (tester) async {
    final calls = <String>[];
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
      calls.add('${call.method} ${call.arguments}');
      return null;
    });
    await tester.pumpWidget(_app(FilledButton(onPressed: () {}, child: const Text('Save'))));
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(calls, contains('HapticFeedback.vibrate HapticFeedbackType.selectionClick'));
  });
}
