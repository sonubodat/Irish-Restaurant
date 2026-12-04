#!/bin/sh
# Rebuild TextureCraft sets into out/<name>_<map>.png:  ./export.sh meat carrot ...
cd "$(dirname "$0")" || exit 1
T=${TEXTURECRAFT:-$HOME/Downloads/texturecraft-cli-0.6.1-macos-universal/texturecraft-cli}
for t in "$@"; do
  "$T" batch "$t.json" >/dev/null && "$T" export "$t.tcraft" "out/.$t" --size 1024 >/dev/null || exit 1
  for f in "out/.$t"/*.png; do mv "$f" "out/${t}_${f##*_}"; done
  rmdir "out/.$t"
done
