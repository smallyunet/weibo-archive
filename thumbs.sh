#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p thumbs
node -e '
  global.window = {};
  require("./archive-data.js");
  for (const block of window.weiboArchive.flatMap(post => post.blocks)) {
    if (block.type === "image" && block.width > 60) console.log(block.src);
  }
' | while IFS= read -r src; do
  magick "${src}[0]" -auto-orient -thumbnail '320x320^' -gravity center \
    -extent 320x320 -strip -quality 78 "thumbs/${src##*/}.webp"
done
