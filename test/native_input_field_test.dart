import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:panda_iptv/core/localization/app_localizations.dart';
import 'package:panda_iptv/core/services/native_keyboard.dart';
import 'package:panda_iptv/core/widgets/native_input_field.dart';

void main() {
  const channel = MethodChannel('panda_iptv/native_input');

  Widget app(TextEditingController controller, List<String> submitted) {
    return MaterialApp(
      localizationsDelegates: const [AppLocalizations.delegate],
      home: Scaffold(
        body: NativeInputField(
          controller: controller,
          hint: 'BUSCAR',
          autofocus: true,
          onSubmitted: submitted.add,
          builder: (focusNode) =>
              TextField(controller: controller, focusNode: focusNode),
        ),
      ),
    );
  }

  tearDown(() {
    NativeKeyboard.enabled.value = false;
    // Sem isto o JSON de tradução em cache trava o carregamento no teste seguinte.
    rootBundle.clear();
  });

  for (final isTv in [true, false]) {
    test('liga o teclado nativo somente em TV (isTv: $isTv)', () async {
      TestWidgetsFlutterBinding.ensureInitialized();
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(channel, (_) async => isTv);
      await NativeKeyboard.load();
      expect(NativeKeyboard.enabled.value, isTv);
    });
  }

  testWidgets('modo padrão não usa o diálogo nativo', (tester) async {
    var calls = 0;
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(channel,
        (_) async {
      calls++;
      return null;
    });
    await tester.pumpWidget(app(TextEditingController(), []));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(TextField));
    await tester.pump();
    expect(calls, 0);
  });

  testWidgets('OK do controle abre o diálogo e entrega o texto', (tester) async {
    NativeKeyboard.enabled.value = true;
    tester.binding.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, (_) async => 'globo');
    final controller = TextEditingController();
    final submitted = <String>[];
    await tester.pumpWidget(app(controller, submitted));
    await tester.pumpAndSettle();
    await tester.sendKeyEvent(LogicalKeyboardKey.select);
    await tester.pumpAndSettle();
    expect(controller.text, 'globo');
    expect(submitted, ['globo']);
  });

  testWidgets('cancelar mantém o texto', (tester) async {
    NativeKeyboard.enabled.value = true;
    tester.binding.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, (_) async => null);
    final controller = TextEditingController(text: 'antes');
    final submitted = <String>[];
    await tester.pumpWidget(app(controller, submitted));
    await tester.pumpAndSettle();
    await tester.sendKeyEvent(LogicalKeyboardKey.select);
    await tester.pumpAndSettle();
    expect(controller.text, 'antes');
    expect(submitted, isEmpty);
  });
}
