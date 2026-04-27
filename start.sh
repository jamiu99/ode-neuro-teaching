#!/bin/bash
# ODE Neural Dynamics Explorer - Start Script
# Frontend: http://localhost:5180
# Backend:  http://localhost:8010

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

cleanup() {
    echo ""
    echo "Shutting down..."
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    wait $BACKEND_PID $FRONTEND_PID 2>/dev/null
    echo "Done."
    exit 0
}

trap cleanup SIGINT SIGTERM

echo "=== Neural Dynamics Explorer ==="
echo ""

# Start backend
echo "[Backend] Starting on :8010 ..."
cd "$SCRIPT_DIR/backend"
uv run uvicorn app.main:app --reload --port 8010 &
BACKEND_PID=$!

# Start frontend
echo "[Frontend] Starting on :5180 ..."
cd "$SCRIPT_DIR/frontend"
pnpm dev &
FRONTEND_PID=$!

echo ""
echo "Frontend: http://localhost:5180"
echo "Backend:  http://localhost:8010"
echo "API Docs: http://localhost:8010/docs"
echo ""
echo "Press Ctrl+C to stop all services."

wait
