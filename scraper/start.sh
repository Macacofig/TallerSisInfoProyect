
#!/bin/bash

set -Eeuo pipefail

WEBSOCKIFY_PID=""
NODE_PID=""
NGINX_PID=""

cleanup() {
    echo "Cerrando servicios..."

    trap - EXIT SIGINT SIGTERM

    for PID in "$NGINX_PID" "$NODE_PID" "$WEBSOCKIFY_PID"; do
        if [[ -n "$PID" ]] && kill -0 "$PID" 2>/dev/null; then
            kill -TERM "$PID" 2>/dev/null || true
        fi
    done

    for PID in "$NGINX_PID" "$NODE_PID" "$WEBSOCKIFY_PID"; do
        if [[ -n "$PID" ]]; then
            wait "$PID" 2>/dev/null || true
        fi
    done

    echo "Servicios cerrados."
}

trap cleanup EXIT
trap 'exit 0' SIGINT SIGTERM

echo "Preparando archivo central de tokens..."

mkdir -p /app/data
touch /app/data/vnc-tokens.txt

echo "Iniciando websockify..."

websockify \
    --web=/usr/share/novnc/ \
    --token-plugin=TokenFile \
    --token-source=/app/data/vnc-tokens.txt \
    6080 &

WEBSOCKIFY_PID=$!

echo "Iniciando API del scraper..."

node src/app.js &

NODE_PID=$!

echo "Esperando inicio de servicios..."

sleep 2

if ! kill -0 "$WEBSOCKIFY_PID" 2>/dev/null; then
    echo "Error: websockify no pudo iniciarse."
    exit 1
fi

if ! kill -0 "$NODE_PID" 2>/dev/null; then
    echo "Error: Express no pudo iniciarse."
    exit 1
fi

echo "Iniciando Nginx..."

nginx -g "daemon off;" &

NGINX_PID=$!

sleep 2

if ! kill -0 "$NGINX_PID" 2>/dev/null; then
    echo "Error: Nginx no pudo iniciarse."
    exit 1
fi

echo "Todos los servicios están funcionando."

wait -n "$WEBSOCKIFY_PID" "$NODE_PID" "$NGINX_PID"

echo "Un servicio terminó inesperadamente."
exit 1
