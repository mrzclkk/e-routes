#!/usr/bin/env bash
# Stop hook — CLAUDE.md: "Bir işi bitmiş saymadan önce DÖRT KAPI da temiz
# geçmeli: typecheck, lint, format:check, test."
#
# Davranış:
#   - src/ veya tests/ altında (çalışan ağaç veya index) değişiklik yoksa
#     anında geçer — soru-cevap turlarını yavaşlatmaz.
#   - Bir Stop hook'unun tetiklediği turda tekrar çalışmaz (döngü koruması).
#   - Kapı takılırsa çıkış 2 => tur bitmez, stderr Claude'a gider, düzeltir.
#
# ADVISORY yapmak istersen (bloklamasın, yalnız uyarsın): aşağıdaki
# "exit 2" satırını "exit 0" yap.

root=${CLAUDE_PROJECT_DIR:-$(pwd)}
cd "$root" || exit 0

active=$(cat | jq -r '.stop_hook_active // false')
[ "$active" = "true" ] && exit 0

# Kod değişmediyse boşuna çalıştırma.
if git diff --quiet -- src tests 2>/dev/null \
  && git diff --cached --quiet -- src tests 2>/dev/null; then
  exit 0
fi

fails=""
npm run --silent typecheck   >/dev/null 2>&1 || fails="$fails typecheck"
npm run --silent lint        >/dev/null 2>&1 || fails="$fails lint"
npm run --silent format:check >/dev/null 2>&1 || fails="$fails format:check"
npm test  --silent           >/dev/null 2>&1 || fails="$fails test"

[ -z "$fails" ] && exit 0

{
  echo "DÖRT KAPI TAKILDI:$fails"
  echo "İş 'bitti' sayılmaz (CLAUDE.md). Sırayla:"
  echo "  1) 'npm run lint:fix && npm run format' — güvenli otomatik düzeltmeler"
  echo "  2) kalan typecheck/test hatalarını gider"
  echo "  3) '/gates' skill'i ile yeniden doğrula"
} >&2
exit 2
