import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:media_kit/media_kit.dart';
import 'package:media_kit_video/media_kit_video.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/theme/app_colors.dart';

/// Mostra o vídeo de abertura (2s) só na primeira execução e depois libera o [child].
/// Qualquer toque, tecla ou o botão Voltar pula a abertura. Falha de vídeo nunca trava o app.
class IntroGate extends StatefulWidget {
  final Widget child;
  const IntroGate({super.key, required this.child});

  static const String seenKey = 'panda_intro_seen_v1';

  @override
  State<IntroGate> createState() => _IntroGateState();
}

class _IntroGateState extends State<IntroGate> {
  bool _checked = false;
  bool _showIntro = false;

  @override
  void initState() {
    super.initState();
    _decide();
  }

  Future<void> _decide() async {
    var seen = true;
    try {
      final prefs = await SharedPreferences.getInstance();
      seen = prefs.getBool(IntroGate.seenKey) ?? false;
      if (!seen) await prefs.setBool(IntroGate.seenKey, true);
    } catch (_) {}
    if (!mounted) return;
    setState(() {
      _showIntro = !seen;
      _checked = true;
    });
  }

  @override
  Widget build(BuildContext context) {
    if (!_checked) return const ColoredBox(color: AppColors.canvas);
    if (!_showIntro) return widget.child;
    return _IntroScreen(onDone: () {
      if (mounted) setState(() => _showIntro = false);
    });
  }
}

class _IntroScreen extends StatefulWidget {
  final VoidCallback onDone;
  const _IntroScreen({required this.onDone});

  @override
  State<_IntroScreen> createState() => _IntroScreenState();
}

class _IntroScreenState extends State<_IntroScreen> {
  late final Player _player = Player();
  late final VideoController _controller = VideoController(_player);
  final List<StreamSubscription> _subs = [];
  Timer? _safety;
  bool _started = false;
  bool _done = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    final size = MediaQuery.of(context).size;
    final file = size.width >= size.height ? 'intro_horizontal.mp4' : 'intro_vertical.mp4';
    _subs.add(_player.stream.completed.listen((c) {
      if (c) _finish();
    }));
    _subs.add(_player.stream.error.listen((_) => _finish()));
    // Rede de segurança: o vídeo tem 2s; passou disso, segue para o app
    _safety = Timer(const Duration(seconds: 5), _finish);
    _player.setVolume(0);
    _player.open(Media('asset:///assets/videos/$file'));
  }

  void _finish() {
    if (_done) return;
    _done = true;
    widget.onDone();
  }

  @override
  void dispose() {
    _safety?.cancel();
    for (final s in _subs) {
      s.cancel();
    }
    _player.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (_, __) => _finish(),
      child: Scaffold(
        backgroundColor: AppColors.canvas,
        body: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: _finish,
          // Sem nada focável na abertura: o autofoco recebe a tecla só para pular
          child: Focus(
            autofocus: true,
            onKeyEvent: (_, event) {
              if (event is KeyDownEvent && event.logicalKey != LogicalKeyboardKey.goBack) {
                _finish();
                return KeyEventResult.handled;
              }
              return KeyEventResult.ignored;
            },
            child: SizedBox.expand(
              child: Video(
                controller: _controller,
                controls: NoVideoControls,
                fill: AppColors.canvas,
                fit: BoxFit.cover,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
