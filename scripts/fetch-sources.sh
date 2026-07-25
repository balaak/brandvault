#!/usr/bin/env bash
#
# Clones the five upstream logo collections into _sources/ (~380 MB, gitignored).
# Run this before `npm run data`.
#
# Re-run periodically: Simple Icons removes brands on request, and a stale
# mirror keeps serving marks their owners have asked to have taken down.
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p _sources
cd _sources

clone () {
  local name=$1 url=$2
  if [ -d "$name" ]; then
    echo "→ $name exists, pulling latest"
    git -C "$name" pull --quiet --depth 1 || echo "  (pull failed, keeping existing checkout)"
    return
  fi
  echo "→ cloning $name"
  git clone --depth 1 --quiet "$url" "$name"
}

clone simple-icons https://github.com/simple-icons/simple-icons.git
clone svgl         https://github.com/pheralb/svgl.git
clone lobe-icons   https://github.com/lobehub/lobe-icons.git
clone devicon      https://github.com/devicons/devicon.git
clone gilbarbara   https://github.com/gilbarbara/logos.git

echo
echo "✓ sources ready — now run: npm run data"
