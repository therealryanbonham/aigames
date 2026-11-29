#!/bin/bash
# Build the game and publish it into the AI Games site.
#
#   ./publish.sh
#       Builds into ../../docs/adventures-in-dreamland/ (the AI Games site, served by GitHub Pages),
#       with the site's shared footer and a strict Content Security Policy (tools/aigames-wrap.js).
#       Then add a version to docs/changelog/data.js if this is a new release, and commit.
#
#   ./publish.sh --zip
#       Makes a stand-alone copy in dist/adventures-in-dreamland/ and dist/adventures-in-dreamland.zip,
#       without the AI Games footer, for uploading somewhere else.
set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TWEEGO="$SCRIPT_DIR/tools/tweego/tweego"
MODE="aigames"
OUT="$(cd "$SCRIPT_DIR/../.." && pwd)/docs/adventures-in-dreamland"
if [ "$1" = "--zip" ]; then
    MODE="zip"
    OUT="$SCRIPT_DIR/dist/adventures-in-dreamland"
elif [ ! -d "$SCRIPT_DIR/../../docs" ]; then
    echo "Cannot find the AI Games docs/ folder at $SCRIPT_DIR/../../docs. Use ./publish.sh --zip instead." >&2
    exit 2
fi
[ -x "$TWEEGO" ] || { echo "Tweego not found at $TWEEGO (it is git-ignored; download it from https://www.motoslave.net/tweego/)." >&2; exit 2; }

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
