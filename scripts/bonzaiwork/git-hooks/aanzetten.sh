#!/bin/sh
# Zet de pre-push-hook van BonzaiWork aan voor deze clone en al zijn worktrees (docs/bonzaiwork/README.md,
# "Vóór het pushen"). De hook komt als kopie in de gedeelde git-map, met een absoluut pad: een worktree die
# op een commit zonder deze map staat, of die later weg is, laat de push dan niet zonder controle door.
set -e
here="$(cd "$(dirname "$0")" && pwd)"
hooks="$(git -C "$here" rev-parse --path-format=absolute --git-common-dir)/bonzaiwork-hooks"
mkdir -p "$hooks"
cp "$here/pre-push" "$hooks/pre-push"
chmod +x "$hooks/pre-push"
current="$(git -C "$here" config core.hooksPath || true)"
if [ -n "$current" ] && [ "$current" != "$hooks" ]; then
  echo "core.hooksPath was $current; de pre-push-hook van BonzaiWork vervangt dat (docs/bonzaiwork/README.md, \"Vóór het pushen\")." >&2
fi
git -C "$here" config core.hooksPath "$hooks"
