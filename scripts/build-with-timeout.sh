#!/bin/bash

# Build script with proper timeout and cleanup
# Usage: ./scripts/build-with-timeout.sh [timeout_seconds]

set -e

TIMEOUT=${1:-300}  # Default 5 minutes

echo "Starting Next.js build with ${TIMEOUT}s timeout..."

# Use timeout command directly with npm run build
if timeout $TIMEOUT npm run build; then
    echo "✅ Build completed successfully"
    exit 0
else
    exit_code=$?
    if [ $exit_code -eq 124 ]; then
        echo "❌ Build timed out after ${TIMEOUT} seconds"
        exit 1
    else
        echo "❌ Build failed with exit code $exit_code"
        exit $exit_code
    fi
fi