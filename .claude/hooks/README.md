# .claude/hooks

`.claude/settings.json` → `hooks` bunları bağlar. Hepsi repoya dahil, ekip
ortak kullanır.

| Hook | Olay | Ne yapar | Kapatmak |
| --- | --- | --- | --- |
| `guard-paths.sh` | PreToolUse `Edit\|Write\|MultiEdit` | `.env`, `package-lock.json`, `ios/`, `android/`, `scripts/.credentials/` düzenlemelerini bloklar (çıkış 2). | `settings.json` → `hooks.PreToolUse` girdisini sil. |
| `format-changed.sh` | PostToolUse `Edit\|Write\|MultiEdit` | Yazılan dosyayı `prettier --write --ignore-unknown` ile biçimler. Hiçbir zaman bloklamaz. | `hooks.PostToolUse` girdisini sil. |
| `run-gates.sh` | Stop | `src/` veya `tests/` değiştiyse dört kapıyı (`typecheck`, `lint`, `format:check`, `test`) çalıştırır; takılırsa turu bitirmez (çıkış 2). Değişiklik yoksa anında geçer. | `run-gates.sh` içindeki son `exit 2` → `exit 0` yap (advisory), ya da `hooks.Stop` girdisini sil. |

Bağımlılık: `jq` (`/usr/bin/jq`, macOS'ta var), `node_modules/.bin/prettier`.

Elle deneme:

```bash
echo '{"tool_input":{"file_path":".env"}}'            | .claude/hooks/guard-paths.sh   ; echo "exit=$?"
echo '{"tool_input":{"file_path":"src/theme/index.ts"}}' | .claude/hooks/format-changed.sh ; echo "exit=$?"
echo '{"stop_hook_active":false}'                     | .claude/hooks/run-gates.sh     ; echo "exit=$?"
```
