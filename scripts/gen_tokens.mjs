#!/usr/bin/env node
// Gera app_colors.dart e tokens.css a partir de design/tokens.json.
// Uso: node scripts/gen_tokens.mjs [--check]   (--check falha se os gerados estiverem desatualizados)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { colors } = JSON.parse(readFileSync(join(root, 'design/tokens.json'), 'utf8'));
const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const hex = (n) => n.toString(16).toUpperCase().padStart(2, '0');

const dart = ['// GERADO por scripts/gen_tokens.mjs a partir de design/tokens.json. NAO EDITE.',
  "import 'package:flutter/material.dart';", '',
  '/// Design Tokens de Cor - Panda IPTV',
  '/// Oriental Brutalismo Minimalista com Destaque em Azul Eletrico',
  'class AppColors {'];
const css = ['/* GERADO por scripts/gen_tokens.mjs a partir de design/tokens.json. NAO EDITE. */', ':root {'];
for (const [name, c] of Object.entries(colors)) {
  const rgb = c.value.slice(1);
  const a = c.alpha ?? 1;
  dart.push(`  /// ${c.doc}`, `  static const Color ${name} = Color(0x${hex(Math.round(a * 255))}${rgb.toUpperCase()});`);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(rgb.slice(i, i + 2), 16));
  css.push(`  --${kebab(name)}: ${a === 1 ? '#' + rgb.toLowerCase() : `rgba(${r}, ${g}, ${b}, ${a})`};`);
  css.push(`  --${kebab(name)}-rgb: ${r}, ${g}, ${b}; /* uso: rgba(var(--${kebab(name)}-rgb), 0.5) — color-mix nao existe em TVs antigas */`);
}
dart.push('}', '');
css.push('}', '');

const outputs = [
  [join(root, 'lib/core/theme/app_colors.dart'), dart.join('\n')],
  [join(root, 'tv/src/styles/tokens.css'), css.join('\n')],
];
let stale = false;
for (const [path, content] of outputs) {
  if (process.argv.includes('--check')) {
    if (!existsSync(path) || readFileSync(path, 'utf8') !== content) { console.error('desatualizado:', path); stale = true; }
  } else writeFileSync(path, content);
}
if (stale) process.exit(1);
