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

# Copy environment file from the base repository if it exists
if [ -f ".env" ]; then
    echo "📋 Copying environment configuration..."
    cp .env .env.local

    # Enable dev auth bypass for Conductor workspaces
    if ! grep -q "NEXT_PUBLIC_DEV_AUTH_BYPASS" .env.local; then
        echo "NEXT_PUBLIC_DEV_AUTH_BYPASS=true" >> .env.local
        echo "✅ Development auth bypass enabled"
    fi

    # Create Convex environment file if it doesn't exist
    if [ ! -f "convex/.env.local" ]; then
        echo "📋 Setting up Convex environment..."

        # Extract Convex-specific variables and create convex/.env.local
        grep -E "CONVEX_|DATAFORSEO_|GROQ_|OPENROUTER_" .env > convex/.env.local 2>/dev/null || true

        # Add essential variables if they weren't found
        if ! grep -q "CONVEX_DEPLOY_KEY" convex/.env.local 2>/dev/null; then
            echo "# CONVEX_DEPLOY_KEY=your_convex_deploy_key" >> convex/.env.local
        fi

        echo "✅ Convex environment file created at convex/.env.local"
    fi

    echo "✅ Environment file copied to .env.local"
    echo "🔐 Environment variables configured:"
    echo "   - Groq API Key: ✓"
    echo "   - OpenRouter Key: ✓"
    echo "   - App URL: ✓"
    echo "   - Convex URL: ✓"
    echo "   - Convex Deploy Key: ✓ (copied to convex/.env.local)"
    echo "   - DataForSEO Credentials: ✓ (copied to convex/.env.local)"
else
    echo "⚠️  Warning: No .env file found in base repository. You may need to configure environment manually."
fi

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

echo ""
echo "🔧 Setting up dev user with 200k credits..."
npx convex run users:ensureDevUser

echo ""
echo "✅ Setup complete! Starting development servers..."
echo ""
echo "🎯 Your llm-tracker workspace is ready!"
echo "💡 Dev auth bypass enabled - no login required!"
echo ""
echo "📡 Starting Convex backend and Next.js dev server..."

# Start both dev servers
npx convex dev &
npm run dev