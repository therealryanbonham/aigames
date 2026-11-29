#!/bin/bash
# Build and serve Adventures in Dreamland
# Usage: ./serve.sh [port]
#   port defaults to 8080

set -e

PORT="${1:-8080}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TWEEGO="$SCRIPT_DIR/tools/tweego/tweego"
STORY="$SCRIPT_DIR/src"
BUILD_DIR="$SCRIPT_DIR/build"

# Compile
echo "Compiling story with tweego..."
mkdir -p "$BUILD_DIR"
"$TWEEGO" -f sugarcube-2 -o "$BUILD_DIR/index.html" "$STORY"
echo "Build complete: $BUILD_DIR/index.html"

# Ensure audio symlink exists
if [ ! -L "$BUILD_DIR/audio" ] && [ ! -d "$BUILD_DIR/audio" ]; then
    ln -sf ../audio "$BUILD_DIR/audio"
    echo "Linked audio folder"
fi

# Ensure fonts symlink exists (self-hosted web fonts, no third-party requests)
if [ ! -L "$BUILD_DIR/fonts" ] && [ ! -d "$BUILD_DIR/fonts" ]; then
    ln -sf ../fonts "$BUILD_DIR/fonts"
    echo "Linked fonts folder"
fi

# Ensure media symlink exists (locally hosted video, no third-party requests)
if [ ! -L "$BUILD_DIR/media" ] && [ ! -d "$BUILD_DIR/media" ]; then
    ln -sf ../media "$BUILD_DIR/media"
    echo "Linked media folder"
fi

# Kill any existing server on this port
lsof -ti:$PORT | xargs kill -9 2>/dev/null || true

# Serve with range request support (fixes audio streaming)
echo ""
echo "Starting server at http://localhost:$PORT"
echo "Press Ctrl+C to stop"
echo ""
python3 -c "
import http.server
import os, sys

class RangeHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if 'Range' in self.headers:
            self.send_partial()
        else:
            super().do_GET()

    def send_partial(self):
        path = self.translate_path(self.path)
        if not os.path.isfile(path):
            self.send_error(404)
            return
        file_size = os.path.getsize(path)
        range_header = self.headers['Range']
        start, end = 0, file_size - 1
        if range_header.startswith('bytes='):
            parts = range_header[6:].split('-')
            start = int(parts[0]) if parts[0] else 0
            end = int(parts[1]) if parts[1] else file_size - 1
        length = end - start + 1
        self.send_response(206)
        ctype = self.guess_type(path)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Range', f'bytes {start}-{end}/{file_size}')
        self.send_header('Content-Length', str(length))
        self.send_header('Accept-Ranges', 'bytes')
        self.end_headers()
        with open(path, 'rb') as f:
            f.seek(start)
            self.wfile.write(f.read(length))

    def log_message(self, format, *args):
        status = args[1] if len(args) > 1 else ''
        if '404' in str(status):
            super().log_message(format, *args)
        elif self.path.endswith(('.mp3', '.wav', '.ogg')):
            return  # suppress noisy audio request logs
        else:
            super().log_message(format, *args)

os.chdir('$BUILD_DIR')
server = http.server.ThreadingHTTPServer(('', $PORT), RangeHTTPRequestHandler)
server.serve_forever()
"
