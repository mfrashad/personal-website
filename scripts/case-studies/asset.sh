#!/usr/bin/env bash
# Optimise one source file into public/case-studies/<slug>/<name>.
#   images -> .webp (max 1800px wide, q80; PNG screenshots keep sharp text)
#   videos -> .mp4 (h264, no audio, max 1280 wide, crf 28, faststart) + <name>-poster.webp
# Usage: scripts/case-studies/asset.sh <src> <slug> <name-without-ext> [maxWidth] [start-seconds] [duration-seconds]
set -euo pipefail
src="$1"; slug="$2"; name="$3"; maxw="${4:-1800}"; ss="${5:-}"; dur="${6:-}"
root="$(cd "$(dirname "$0")/../.." && pwd)"
out="$root/public/case-studies/$slug"
mkdir -p "$out"
ext="$(echo "${src##*.}" | tr '[:upper:]' '[:lower:]')"
case "$ext" in
  mp4|mov|webm|mkv|m4v|gif)
    vw=$(( maxw > 1280 ? 1280 : maxw ))
    args=()
    [ -n "$ss" ] && args+=(-ss "$ss")
    [ -n "$dur" ] && args+=(-t "$dur")
    ffmpeg -loglevel error -y "${args[@]}" -i "$src" -an -vf "scale='min($vw,iw)':-2,fps=30" -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart "$out/$name.mp4"
    ffmpeg -loglevel error -y -i "$out/$name.mp4" -frames:v 1 -vf "scale='min($vw,iw)':-2" "$out/$name-poster.webp"
    echo "/case-studies/$slug/$name.mp4 $(du -h "$out/$name.mp4" | cut -f1)"
    ;;
  png|jpg|jpeg|webp|avif|heic|tif|tiff|bmp)
    magick "$src" -auto-orient -resize "${maxw}x>" -strip -quality 80 "$out/$name.webp"
    dims=$(magick identify -format "%wx%h" "$out/$name.webp")
    echo "/case-studies/$slug/$name.webp $dims $(du -h "$out/$name.webp" | cut -f1)"
    ;;
  svg)
    cp "$src" "$out/$name.svg"; echo "/case-studies/$slug/$name.svg"
    ;;
  *) echo "unsupported: $src" >&2; exit 1 ;;
esac
