# PANDA IPTV // TV (Samsung Tizen + LG webOS)

App web (Vue 3 + Vite + TypeScript) que roda nas TVs Samsung e LG. Vive no mesmo repositorio do app Flutter e reaproveita o que da:

| Compartilhado | Como |
| :--- | :--- |
| i18n | `../assets/i18n/*.json` importado via alias `@i18n` (fonte unica) |
| Cores | `../design/tokens.json` gera `app_colors.dart` e `tv/src/styles/tokens.css` (`node scripts/gen_tokens.mjs`) |
| Componentes | `src/components/*.vue` espelham `lib/core/widgets/*.dart` 1:1; 1px == 1dp |
| API Xtream | `src/core/xtream.ts` e port de `lib/features/auth/data` e `lib/features/live/data` |
| Versao | `../pubspec.yaml` (o script de pacote injeta nos manifestos) |

## Desenvolvimento
```
cd tv && npm install && npm run dev      # navegador; setas + Enter + Esc/Backspace = Voltar
npm run build                             # tv/dist (bundle legado SystemJS, base './')
```

## Empacotar
- webOS: `scripts/package_tv.sh webos` (gera `.ipk` em `dist/`; requer `ares-package`).
- Tizen: `TIZEN_PROFILE=<perfil> scripts/package_tv.sh tizen` (gera `.wgt`; requer Tizen Studio CLI e certificado Samsung).

## Testar na TV
- LG: ativar Developer Mode na TV, `ares-setup-device`, `ares-install`, `ares-launch`.
- Samsung: Developer Mode (Apps > 12345), IP do PC, Device Manager do Tizen Studio, Run on TV.

## Navegacao D-Pad
`src/core/spatialNav.ts`: foco geometrico entre elementos `[data-focusable]`. Todo elemento interativo novo DEVE ter `data-focusable` e usar as classes `.card`/`.btn`/`.input` (foco neon). Voltar: webOS 461, Tizen 10009.

## Paridade com o Flutter (estado atual)
Fiel ao Flutter: design system (BentoCard, BrutalistButton, HankoBadge, chips), Login, Hub (hero, bento, recentes), Ao Vivo (busca, categorias, favoritar). Filmes (grade, detalhes com backdrop, banner de retomada, elenco TMDB, tela de ator, títulos semelhantes casados com o catálogo) e Séries (grade, detalhes, temporadas/episódios, visto, retomada, títulos semelhantes). Player com OSD focável (timeline, ±10s/±30s, volume/mudo, ajuste de tela), carregamento com capa, erro com tentar novamente, painel de episódios, próximo episódio com contagem, visto automático em 90%, zapping CH+/CH-, programa no ar no OSD e painel CANAIS & GUIA (EPG) em 3 colunas. Loaders HankoLoader/BrutalistSkeleton, transição entre telas e toast animado. Abertura de 2s na primeira visita (`IntroOverlay.vue`), usando os MP4 de `assets/videos/` (mesmos do Flutter, `@videos`). Favoritos, Histórico (com confirmação de limpar) e Configurações (servidor, idioma, sobre). Sem doação no `tv/`, por precaução com a revisão das lojas de TV. Pendentes: filtros avançados, atualização in-app. Só no `tv/` (falta portar para o Flutter): títulos semelhantes em Séries (`series_detail_screen.dart`).
