#!/usr/bin/env bash
# Empacota a versao TV (web) para webOS (.ipk) ou Tizen (.wgt).
# Uso: scripts/package_tv.sh <webos|tizen>
set -euo pipefail
cd "$(dirname "$0")/../tv"
TARGET="${1:?uso: package_tv.sh <webos|tizen>}"
VERSION="$(grep -m1 '^version:' ../pubspec.yaml | sed 's/version: *//; s/+.*//')"

npm ci
npm run build

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
cp -r dist/. "$STAGE/"
mkdir -p ../dist

case "$TARGET" in
  webos)
    cp platforms/webos/* "$STAGE/"
    sed -i "s/\"version\": \"[^\"]*\"/\"version\": \"$VERSION\"/" "$STAGE/appinfo.json"
    npx --yes -p @webos-tools/cli ares-package "$STAGE" -o ../dist
    ;;
  tizen)
    cp platforms/tizen/* "$STAGE/"
    sed -i "s/ version=\"[^\"]*\" viewmodes/ version=\"$VERSION\" viewmodes/" "$STAGE/config.xml"
    # Requer Tizen Studio CLI no PATH e perfil de certificado Samsung: tizen cli-config / security-profiles
    tizen package -t wgt -s "${TIZEN_PROFILE:?defina TIZEN_PROFILE}" -o ../dist -- "$STAGE"
    ;;
  *) echo "alvo invalido: $TARGET" >&2; exit 1 ;;
esac
echo "OK: artefato em dist/"
