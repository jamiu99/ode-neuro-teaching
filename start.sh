#!/bin/bash
# ODE Neural Dynamics Explorer - Start Script
#
# Usage:
#   ./start.sh              # 构建前端 + 启动前端(preview) + 后端
#   ./start.sh frontend     # 仅构建并启动前端
#   ./start.sh backend      # 仅启动后端
#   ./start.sh dev          # 开发模式（vite dev + 后端）
#   ./start.sh all          # 同默认

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
MODE="${1:-all}"

PIDS=()

cleanup() {
    echo ""
    echo "Shutting down..."
    for pid in "${PIDS[@]}"; do
        kill "$pid" 2>/dev/null
    done
    for pid in "${PIDS[@]}"; do
        wait "$pid" 2>/dev/null
    done
    echo "Done."
    exit 0
}

trap cleanup SIGINT SIGTERM

start_backend() {
    echo "[Backend] Starting on :8010 ..."
    cd "$SCRIPT_DIR/backend"
    uv run uvicorn app.main:app --reload --port 8010 &
    PIDS+=($!)
}

build_frontend() {
    echo "[Frontend] Building ..."
    cd "$SCRIPT_DIR/frontend"
    pnpm build || { echo "Build failed!"; exit 1; }
}

start_frontend_preview() {
    echo "[Frontend] Starting preview on :5180 ..."
    cd "$SCRIPT_DIR/frontend"
    pnpm preview &
    PIDS+=($!)
}

start_frontend_dev() {
    echo "[Frontend] Starting dev on :5180 ..."
    cd "$SCRIPT_DIR/frontend"
    pnpm dev &
    PIDS+=($!)
}

echo "=== Neural Dynamics Explorer ==="
echo ""

case "$MODE" in
    frontend|fe|f)
        build_frontend
        start_frontend_preview
        echo ""
        echo "Frontend: http://localhost:5180"
        ;;
    backend|be|b)
        start_backend
        echo ""
        echo "Backend:  http://localhost:8010"
        echo "API Docs: http://localhost:8010/docs"
        ;;
    dev|d)
        start_backend
        start_frontend_dev
        echo ""
        echo "Frontend: http://localhost:5180 (dev)"
        echo "Backend:  http://localhost:8010"
        ;;
    all|"")
        build_frontend
        start_backend
        start_frontend_preview
        echo ""
        echo "Frontend: http://localhost:5180 (production build)"
        echo "Backend:  http://localhost:8010"
        echo "API Docs: http://localhost:8010/docs"
        ;;
    *)
        echo "Unknown mode: $MODE"
        echo ""
        echo "Usage: ./start.sh [mode]"
        echo "  all               - 构建前端 + 启动全部（默认）"
        echo "  frontend (fe, f)  - 仅构建并启动前端"
        echo "  backend  (be, b)  - 仅启动后端"
        echo "  dev      (d)      - 开发模式（不构建，热更新）"
        exit 1
        ;;
esac

echo ""
echo "Press Ctrl+C to stop."

wait
