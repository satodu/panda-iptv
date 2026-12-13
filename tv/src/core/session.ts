import { ref } from 'vue';
import type { Account } from './xtream';

const KEY = 'panda_account';
export const account = ref<Account | null>(load());

function load(): Account | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Account) : null;
  } catch { return null; }
}

export function saveSession(a: Account, remember: boolean) {
  account.value = a;
  try {
    if (remember) localStorage.setItem(KEY, JSON.stringify(a));
    else localStorage.removeItem(KEY);
  } catch { /* noop */ }
}

export function clearSession() {
  account.value = null;
  try { localStorage.removeItem(KEY); } catch { /* noop */ }
}
