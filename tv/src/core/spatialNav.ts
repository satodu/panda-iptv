// Navegacao espacial D-Pad para TVs (Tizen/webOS). Sem roubar foco: so move o foco
// do DOM entre elementos [data-focusable] com base na geometria.
import type { Router } from 'vue-router';

const SEL = '[data-focusable]:not([disabled])';
type Dir = 'left' | 'right' | 'up' | 'down';

// Codigos de controle remoto: webOS Back=461, Tizen Back=10009, Escape/Backspace no desktop
const BACK_KEYS = new Set([461, 10009, 27, 8]);
const DIR_KEYS: Record<number, Dir> = { 37: 'left', 38: 'up', 39: 'right', 40: 'down' };

function center(r: DOMRect) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

function pick(from: HTMLElement, dir: Dir, within?: Element): HTMLElement | null {
  const a = center(from.getBoundingClientRect());
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  // Modal aberto: o foco fica preso dentro dele
  const scope: ParentNode = within ?? document.querySelector('[data-modal]') ?? document;
  scope.querySelectorAll<HTMLElement>(SEL).forEach((el) => {
    if (el === from || el.offsetParent === null) return;
    // O menu lateral so e alcancado pela regra de moveWithMenu
    if (!within && el.closest('[data-side-menu]')) return;
    const b = center(el.getBoundingClientRect());
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const main = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
    if (main <= 1) return;
    const cross = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    const score = main + cross * 2.5;
    if (score < bestScore) { bestScore = score; best = el; }
  });
  return best;
}

const sameRow = (a: DOMRect, b: DOMRect) => a.top < b.bottom && b.top < a.bottom;
let lastContent: HTMLElement | null = null;

// Menu lateral: esquerda na borda do conteudo entra nele; direita volta para onde estava.
function moveWithMenu(active: HTMLElement, dir: Dir): boolean {
  const menu = document.querySelector('[data-side-menu]');
  if (!menu || document.querySelector('[data-modal]')) return false;
  if (menu.contains(active)) {
    if (dir === 'up' || dir === 'down') pick(active, dir, menu)?.focus();
    else if (dir === 'right') {
      if (lastContent && document.contains(lastContent)) lastContent.focus();
      else { active.blur(); focusFirst(); }
    }
    return true;
  }
  if (dir !== 'left') return false;
  const next = pick(active, 'left');
  if (next && sameRow(active.getBoundingClientRect(), next.getBoundingClientRect())) next.focus();
  else { lastContent = active; (menu.querySelector<HTMLElement>('[aria-current]') ?? menu.querySelector<HTMLElement>(SEL))?.focus(); }
  return true;
}

export function focusFirst(root: ParentNode = document) {
  const el = root.querySelector<HTMLElement>('[data-autofocus]') ?? root.querySelector<HTMLElement>(SEL);
  el?.focus();
}

export function installSpatialNav(router: Router, onBack?: () => boolean) {
  window.addEventListener('keydown', (e) => {
    const active = document.activeElement as HTMLElement | null;
    const typing = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');

    const dir = DIR_KEYS[e.keyCode];
    if (dir) {
      // Dentro de input: so sai do campo com cima/baixo
      if (typing && (dir === 'left' || dir === 'right')) return;
      e.preventDefault();
      if (!active || !active.matches(SEL)) { focusFirst(); return; }
      if (!moveWithMenu(active, dir)) pick(active, dir)?.focus();
      return;
    }
    if (e.keyCode === 13 && active?.matches(SEL) && active.tagName !== 'INPUT') {
      e.preventDefault();
      active.click();
      return;
    }
    if (BACK_KEYS.has(e.keyCode) && !typing) {
      e.preventDefault();
      if (onBack?.()) return;
      if (window.history.length > 1) router.back();
    }
  });
}
