#!/usr/bin/env bash
# PreToolUse (Edit|Write|MultiEdit) — elle düzenlenmemesi gereken dosyaları
# blokla. Gerekçeler CLAUDE.md → "Bu projeye özgü tuzaklar":
#   - .env  : API anahtarları ASLA commit'lenmez (.env.example güncellenir)
#   - package-lock.json : sürüm elle yükseltilmez, "npx expo install" kullanılır
#   - ios/ android/ : üretilen native klasörler (gitignore)
#   - scripts/.credentials/ : Firebase Admin servis hesabı (tam yönetici)
#
# Çıkış 2 => tool çağrısı iptal, stderr Claude'a gider.
# Kapatmak için .claude/settings.json → hooks.PreToolUse girdisini sil.

input=$(cat)
f=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty')
[ -z "$f" ] && exit 0

base=${f##*/}

case "$f" in
  *.env | *.env.* | .env | .env.*)
    if [ "$base" = ".env.example" ]; then exit 0; fi
    echo "ENGELLENDİ: $f — .env dosyaları elle düzenlenmez (API anahtarları)." >&2
    echo "Yeni anahtar eklenecekse .env.example'ı güncelle, değeri değil (CLAUDE.md)." >&2
    exit 2
    ;;
esac

case "$f" in
  */package-lock.json | package-lock.json)
    echo "ENGELLENDİ: package-lock.json elle düzenlenmez." >&2
    echo "Bağımlılık değişikliği: 'npx expo install <paket>' (CLAUDE.md → sürümleri elle yükseltme)." >&2
    exit 2
    ;;
  */ios/* | ios/* | */android/* | android/*)
    echo "ENGELLENDİ: $f — ios/ ve android/ üretilen klasörlerdir (gitignore)." >&2
    echo "Kaynağı app.config.ts / config plugin üzerinden değiştir." >&2
    exit 2
    ;;
  */scripts/.credentials/* | scripts/.credentials/*)
    echo "ENGELLENDİ: $f — Firebase Admin servis hesabı anahtarı, tam yönetici erişimi. Dokunma." >&2
    exit 2
    ;;
esac

exit 0
