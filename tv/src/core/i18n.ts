import { ref } from 'vue';
import pt from '@i18n/pt_BR.json';
import en from '@i18n/en_US.json';
import es from '@i18n/es_ES.json';

export type Locale = 'pt_BR' | 'en_US' | 'es_ES';
const dicts: Record<Locale, unknown> = { pt_BR: pt, en_US: en, es_ES: es };

function detect(): Locale {
  try {
    const saved = localStorage.getItem('locale') as Locale | null;
    if (saved && saved in dicts) return saved;
  } catch { /* storage indisponivel */ }
  const l = (navigator.language || 'pt-BR').toLowerCase();
  if (l.startsWith('en')) return 'en_US';
  if (l.startsWith('es')) return 'es_ES';
  return 'pt_BR';
}

export const locale = ref<Locale>(detect());

export function setLocale(l: Locale) {
  locale.value = l;
  try { localStorage.setItem('locale', l); } catch { /* noop */ }
}

/** t('auth.title', { code: 500 }) — mesmas chaves do app Flutter */
export function t(key: string, args?: Record<string, string | number>): string {
  let node: unknown = dicts[locale.value];
  for (const part of key.split('.')) {
    node = (node as Record<string, unknown> | undefined)?.[part];
  }
  let out = typeof node === 'string' ? node : key;
  if (args) for (const [k, v] of Object.entries(args)) out = out.split(`{${k}}`).join(String(v));
  return out;
}
