import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Modo de digitação nativo do Android (AlertDialog + EditText).
/// Contorna TVs em que o D-pad não navega no teclado virtual sobre um TextField
/// do Flutter (flutter/flutter#125541 e #154924). Desligado por padrão: o
/// usuário liga na tela de login e vale para o app inteiro.
class NativeKeyboard {
  static const _channel = MethodChannel('panda_iptv/native_input');
  static const _prefsKey = 'panda_native_keyboard';

  static final enabled = ValueNotifier<bool>(false);

  static bool get isSupported =>
      !kIsWeb && defaultTargetPlatform == TargetPlatform.android;

  static Future<void> load() async {
    if (!isSupported) return;
    try {
      final prefs = await SharedPreferences.getInstance();
      enabled.value = prefs.getBool(_prefsKey) ?? false;
    } catch (_) {}
  }

  static Future<void> setEnabled(bool value) async {
    enabled.value = value;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_prefsKey, value);
  }

  /// Retorna o texto confirmado ou `null` se o usuário cancelar.
  static Future<String?> prompt({
    required String title,
    required String hint,
    required String value,
    required String confirmLabel,
    required String cancelLabel,
    TextInputType keyboardType = TextInputType.text,
    bool isPassword = false,
  }) {
    return _channel.invokeMethod<String>('prompt', {
      'title': title,
      'hint': hint,
      'value': value,
      'type': isPassword
          ? 'password'
          : (keyboardType == TextInputType.url ? 'url' : 'text'),
      'confirm': confirmLabel,
      'cancel': cancelLabel,
    });
  }
}
