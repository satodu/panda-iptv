// Pilha de modais: o botao Voltar fecha o modal do topo (guarda de 600ms contra o KeyUp, como no dashboard_screen.dart).
const stack: Array<{ close: () => void; openedAt: number }> = [];
export function registerModal(close: () => void) { const m = { close, openedAt: Date.now() }; stack.push(m); return () => { const i = stack.indexOf(m); if (i >= 0) stack.splice(i, 1); }; }
export function closeTopModal(): boolean {
  const m = stack[stack.length - 1];
  if (!m) return false;
  if (Date.now() - m.openedAt > 600) m.close();
  return true;
}
