#!/bin/bash
# Build a ready-to-upload copy of the game.
#
#   ./publish.sh
#       Makes dist/adventures-in-dreamland/ (index.html plus audio, fonts and media as real files)
#       and dist/adventures-in-dreamland.zip. Upload the folder (or the zip) to any static web host.
#
#   ./publish.sh --aigames /path/to/aigames
#       Publishes into the AI Games site at /path/to/aigames/docs/adventures-in-dreamland/,
#       with the site's shared footer and a strict Content Security Policy (tools/aigames-wrap.js).
#       Then update docs/changelog/data.js there if this is a new version, and commit that repo.
set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TWEEGO="$SCRIPT_DIR/tools/tweego/tweego"
MODE="zip"
OUT="$SCRIPT_DIR/dist/adventures-in-dreamland"
if [ "$1" = "--aigames" ]; then
    [ -d "$2/docs" ] || { echo "Usage: ./publish.sh --aigames /path/to/aigames (needs a docs/ folder)" >&2; exit 2; }
    MODE="aigames"
    OUT="$(cd "$2" && pwd)/docs/adventures-in-dreamland"
fi

rm -rf "$OUT"
[ "$MODE" = "zip" ] && rm -f "$SCRIPT_DIR/dist/adventures-in-dreamland.zip"
mkdir -p "$OUT/audio" "$OUT/fonts" "$OUT/media"

echo "Compiling story with tweego..."
"$TWEEGO" -f sugarcube-2 -o "$OUT/index.html" "$SCRIPT_DIR/src"

echo "Copying audio, fonts and media..."
cp "$SCRIPT_DIR"/audio/*.mp3 "$OUT/audio/"
cp "$SCRIPT_DIR"/fonts/*.woff2 "$OUT/fonts/"
cp -R "$SCRIPT_DIR/fonts/fontawesome" "$SCRIPT_DIR/fonts/LICENSES" "$OUT/fonts/"
cp "$SCRIPT_DIR"/media/*.webp "$OUT/media/"

# Privacy check: the game must not load anything from another website.
if grep -o 'src="https\?://[^"]*"\|url(https\?://[^)]*)' "$OUT/index.html" | grep -q .; then
    echo "STOP: index.html loads something from another website:" >&2
    grep -o 'src="https\?://[^"]*"\|url(https\?://[^)]*)' "$OUT/index.html" >&2
    exit 1
fi

if [ "$MODE" = "aigames" ]; then
    node "$SCRIPT_DIR/tools/aigames-wrap.js" "$OUT/index.html"
    echo ""
    echo "Done. Published to $OUT"
    exit 0
fi

(cd "$SCRIPT_DIR/dist" && zip -qr adventures-in-dreamland.zip adventures-in-dreamland)
echo ""
echo "Done."
echo "  Folder: $OUT"
echo "  Zip:    $SCRIPT_DIR/dist/adventures-in-dreamland.zip ($(du -h "$SCRIPT_DIR/dist/adventures-in-dreamland.zip" | cut -f1))"
echo "To try it locally: cd \"$OUT\" && python3 -m http.server 8080, then open http://localhost:8080"
