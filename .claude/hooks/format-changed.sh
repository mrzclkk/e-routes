#!/usr/bin/env bash
# PostToolUse (Edit|Write|MultiEdit) — az önce yazılan dosyayı Prettier ile
# biçimle. .prettierignore (docs/, .claude/, ios/, android/, assets/ ...) +
# --ignore-unknown sayesinde kapsam dışı / ayrıştırılamayan dosyalar atlanır.
# Amaç: "format:check" kapısına takılmayı kaynağında önlemek.
#
# Her zaman 0 döner — biçimleme başarısız olsa bile düzenlemeyi bloklamaz.
# Kapatmak için .claude/settings.json → hooks.PostToolUse girdisini sil.

f=$(cat | jq -r '.tool_input.file_path // empty')
[ -n "$f" ] || exit 0
[ -f "$f" ] || exit 0

root=${CLAUDE_PROJECT_DIR:-$(pwd)}
bin="$root/node_modules/.bin/prettier"
[ -x "$bin" ] || exit 0

( cd "$root" && "$bin" --write --ignore-unknown "$f" >/dev/null 2>&1 ) || true
exit 0
