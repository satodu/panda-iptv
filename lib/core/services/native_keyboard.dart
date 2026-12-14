import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Modo de digitação nativo do Android (AlertDialog + EditText).
/// Contorna TVs em que o D-pad não navega no teclado virtual sobre um TextField
/// do Flutter (flutter/flutter#125541 e #154924). Ligado automaticamente em TVs;
/// celulares e tablets usam o teclado padrão do Flutter.
class NativeKeyboard {
  static const _channel = MethodChannel('panda_iptv/native_input');

  static final enabled = ValueNotifier<bool>(false);

  static Future<void> load() async {
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return;
    try {
      enabled.value = await _channel.invokeMethod<bool>('isTv') ?? false;
    } catch (_) {}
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
