#!/bin/bash

# Kill existing services to avoid conflicts
echo "Stopping existing services..."
pkill -f "uvicorn app.main:app"
pkill -f "serve -s dist"
pkill -f "react-scripts"
pkill -f "vite"

# Start Backend
echo "Starting Backend..."
cd /home/sttp/pid/backend
# Activate venv if it exists
if [ -d "venv" ]; then
    source venv/bin/activate
fi

# Run uvicorn in background
nohup python -m uvicorn app.main:app --host 0.0.0.0 --port 8080 > backend.log 2>&1 &
BACKEND_PID=$!
echo "Backend started with PID: $BACKEND_PID"

# Start Frontend
echo "Starting Frontend..."
cd /home/sttp/pid/frontend

# Always rebuild to ensure latest changes (colors, api config) are applied
echo "Building Frontend..."
rm -rf dist
npm run build

# Run serve in background
nohup npx serve -s dist -l 3000 > frontend.log 2>&1 &
FRONTEND_PID=$!
echo "Frontend started with PID: $FRONTEND_PID"

echo "============================================"
echo "Deployment Complete"
echo "Frontend: http://localhost:3000"
echo "Backend:  http://localhost:8080"
echo "Logs are in frontend/frontend.log and backend/backend.log"
echo "============================================"
