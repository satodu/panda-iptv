import 'package:flutter/material.dart';
import '../localization/app_localizations.dart';
import '../services/native_keyboard.dart';
import '../theme/app_colors.dart';

/// Envolve um [TextField]. No modo normal mostra o próprio campo; no modo nativo
/// o campo vira um botão (D-pad ou toque) que abre o diálogo do Android.
class NativeInputField extends StatefulWidget {
  final TextEditingController controller;
  final String hint;
  final FocusNode? focusNode;
  final bool autofocus;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;

  /// Recebe o [focusNode] no modo normal e `null` no modo nativo, para o mesmo
  /// nó nunca ficar preso em dois widgets.
  final Widget Function(FocusNode? focusNode) builder;

  const NativeInputField({
    super.key,
    required this.controller,
    required this.hint,
    required this.builder,
    this.focusNode,
    this.autofocus = false,
    this.onChanged,
    this.onSubmitted,
  });

  @override
  State<NativeInputField> createState() => _NativeInputFieldState();
}

class _NativeInputFieldState extends State<NativeInputField> {
  bool _isFocused = false;

  Future<void> _open() async {
    final value = await NativeKeyboard.prompt(
      title: widget.hint,
      hint: widget.hint,
      value: widget.controller.text,
      confirmLabel: context.tr('common.native_input_confirm'),
      cancelLabel: context.tr('common.native_input_cancel'),
    );
    if (value == null || !mounted) return;
    widget.controller.text = value;
    (widget.onSubmitted ?? widget.onChanged)?.call(value);
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<bool>(
      valueListenable: NativeKeyboard.enabled,
      builder: (context, native, _) {
        if (!native) return widget.builder(widget.focusNode);

        return FocusableActionDetector(
          focusNode: widget.focusNode,
          autofocus: widget.autofocus,
          onFocusChange: (focused) => setState(() => _isFocused = focused),
          actions: {
            ActivateIntent: CallbackAction<ActivateIntent>(
              onInvoke: (_) => _open(),
            ),
          },
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: _open,
            child: DecoratedBox(
              position: DecorationPosition.foreground,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(8),
                border: _isFocused
                    ? Border.all(color: AppColors.accentCyan, width: 2)
                    : null,
              ),
              child: ExcludeFocus(
                child: IgnorePointer(child: widget.builder(null)),
              ),
            ),
          ),
        );
      },
    );
  }
}
