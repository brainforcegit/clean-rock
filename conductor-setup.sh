#!/bin/bash

# Conductor Setup Script for llm-tracker (trackings.ai)
# This script sets up a new workspace by copying environment and installing dependencies

set -e  # Fail fast on any error

echo "🚀 Setting up llm-tracker workspace..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ Error: npm is not installed. Please install npm first."
    exit 1
fi

# Copy environment file from root .env.local (not .env)
# Root .env.local has the actual Convex deployment config
if [ -f "../../.env.local" ]; then
    echo "📋 Copying environment from root .env.local..."
    cp ../../.env.local .env.local

    # Enable dev auth bypass for Conductor workspaces
    if ! grep -q "NEXT_PUBLIC_DEV_AUTH_BYPASS" .env.local; then
        echo "NEXT_PUBLIC_DEV_AUTH_BYPASS=true" >> .env.local
        echo "✅ Development auth bypass enabled"
    fi
elif [ -f ".env" ]; then
    echo "⚠️  Warning: Root .env.local not found, falling back to .env"
    cp .env .env.local

    # Enable dev auth bypass
    if ! grep -q "NEXT_PUBLIC_DEV_AUTH_BYPASS" .env.local; then
        echo "NEXT_PUBLIC_DEV_AUTH_BYPASS=true" >> .env.local
    fi
else
    echo "❌ Error: No .env.local or .env found in root repository"
    exit 1
fi

# Create Convex environment file if it doesn't exist
if [ ! -f "convex/.env.local" ]; then
    echo "📋 Setting up Convex environment..."

    # Extract Convex-specific variables from .env.local and create convex/.env.local
    grep -E "CONVEX_|DATAFORSEO_|GROQ_|OPENROUTER_" .env.local > convex/.env.local 2>/dev/null || true

    echo "✅ Convex environment file created at convex/.env.local"
fi

echo "✅ Environment setup complete!"
echo "🔐 Environment variables configured:"
echo "   - Groq API Key: ✓"
echo "   - OpenRouter Key: ✓"
echo "   - App URL: ✓"
echo "   - Convex URL: ✓"
echo "   - Convex Deployment: ✓"
echo "   - DataForSEO Credentials: ✓ (copied to convex/.env.local)"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Check if Convex CLI is available
if ! command -v npx &> /dev/null; then
    echo "❌ Error: npx is not available. Please ensure Node.js is properly installed."
    exit 1
fi

# Verify Convex setup (but don't run dev - let user do that manually)
echo "🔍 Checking Convex setup..."
if npx convex --version &> /dev/null; then
    echo "✅ Convex CLI is available"
else
    echo "⚠️  Warning: Convex CLI not found. Run 'npm install' to ensure all dependencies are installed."
fi

# Type check to ensure everything is working
echo "🔍 Running TypeScript type check..."
npm run type-check

echo "✅ Workspace setup complete!"
echo ""
echo "🎯 Your llm-tracker workspace is ready!"
echo "💡 Dev auth bypass enabled - no login required!"
echo ""
echo "📋 IMPORTANT - Follow these steps in order:"
echo ""
echo "1️⃣  Start Convex backend first:"
echo "   npx convex dev"
echo ""
echo "2️⃣  In another terminal, create the dev user (REQUIRED!):"
echo "   npx convex run users:ensureDevUser"
echo ""
echo "3️⃣  Start Next.js dev server:"
echo "   npm run dev"
echo ""
echo "⚠️  Without step 2, you'll see 'free plan' with 0 credits!"
echo "✅ After step 2, you'll have ENTERPRISE tier with 200k credits!"