# Main Route (/) - crude.space Terminal Interface

## Overview
Primary terminal interface for crude.space productivity app. This serves as the main AI chat terminal with authentication and theme features.

## Purpose
This terminal interface is the core of crude.space's productivity suite, providing AI-powered assistance for general work tasks, brainstorming, and problem-solving within a clean, distraction-free terminal environment.

## Architecture

### Store Structure
- **chatStore.ts**: Manages chat messages, input state, loading/error states with localStorage persistence
- **themeStore.ts**: Manages theme selection, color palettes, and visual effects with persistence

### Components
- **TerminalChat.tsx**: Main terminal interface with crude.space branding and terminal styling
- **TerminalMarkdown.tsx**: Renders AI responses with markdown support for enhanced readability
- **Footer.tsx**: Fixed footer with integrated theme selector, system status, and real-time clock
- **LoadingScreen.tsx**: ASCII art loading screen with authentication flow
- **ThemeProvider.tsx**: Manages theme hydration and prevents flash of unstyled content

### Logic
- **useOpenRouterChatStream.ts**: Custom hook for streaming AI responses via OpenRouter API

### Providers
- **ConvexClientProvider.tsx**: Provides Convex client for backend integration

### Utilities
- **systemPrompt.ts**: Defines the AI system prompt

## Data Flow
1. User authentication via email/OTP flow in LoadingScreen
2. User input → TerminalChat → handleSubmit → useOpenRouterChatStream
3. Stream response chunks → updateLastMessage → chatStore
4. Messages displayed from chatStore with terminal styling and crude.space branding

## Key Features
- **Authentication System**: Email-based access with OTP verification
- **AI Streaming**: Real-time AI responses optimized for productivity workflows
- **Persistent History**: Conversations saved locally for continuity across sessions
- **Terminal Aesthetics**: Clean terminal interface with two professional themes
- **Theme System**: Amber Phosphor and Classic Terminal color schemes
- **Command System**: Built-in commands (/clear) with extensibility for productivity features
- **Auto-scrolling**: Seamless message history navigation
- **Multi-line Support**: Textarea auto-resize for complex queries
- **Loading Animation**: ASCII art with spinning effect during initialization

## Productivity Focus
Designed as a distraction-free AI assistant terminal. The interface prioritizes:
- Clean, minimal design to reduce cognitive load
- Fast response times for efficient workflows
- Persistent context for ongoing work sessions

## State Management
- **Messages**: Array of Message objects (role: user/assistant, content: string)
- **Input**: Current textarea value with auto-resize
- **Loading/Error**: Request state with user-friendly error handling
- **Theme**: Current theme selection and visual effect toggles
- **Authentication**: User session management via localStorage
- **Persistence**: Messages, input, and theme preferences persisted to localStorage for session continuity

## Theme System Details

### Available Themes
1. **Amber Phosphor**: Classic amber CRT monitor appearance with warm orange/amber colors
2. **Classic Terminal**: Modern terminal with blue accents and professional appearance

### Theme Architecture
The theme system is centralized through `themeStore.ts`, providing:
- Dynamic color injection via CSS variables
- Consistent styling across the entire interface
- Real-time theme switching without page reload
- Persistent user preferences via localStorage
- No hydration errors with proper SSR support

### Font System
- Uses Geist Mono font throughout for consistent terminal appearance
- Applied via CSS variables (--font-geist-mono)
- Fallback to system monospace fonts
- No external font dependencies

## Authentication Flow
1. User enters email in LoadingScreen
2. Frontend generates OTP and sends via Convex action
3. User receives email with access code
4. User enters OTP in verification screen
5. Frontend validates OTP and creates/retrieves user via Convex mutation
6. User ID stored in localStorage for session persistence

## Implementation Details

### Theme Persistence Solution
1. **CSS Variables**: Default theme colors set in globals.css
2. **ThemeProvider**: Applies saved theme after hydration
3. **useLayoutEffect**: Prevents flash of default theme
4. **Zustand Persist**: Saves theme preferences to localStorage

### Footer Integration
- Fixed position at bottom of viewport
- Contains theme selector button (bottom-right)
- Shows system status and version
- Real-time clock with seconds display
- Theme panel slides up when selector clicked
- User email display with logout functionality

### Loading Screen
- ASCII art animation with spinning effect
- Authentication flow with email/OTP verification
- Session persistence check on load

### Hydration Fix
- Removed ThemeScript to prevent SSR mismatches
- Added suppressHydrationWarning where needed
- ThemeProvider shows loading state briefly
- CSS variables provide immediate fallback colors

## Future Integration
This terminal will integrate with crude.space's planned 4-terminal layout, working alongside specialized terminals for different productivity tasks and focus enhancement features. The theme system is designed to work across all terminals for a cohesive experience.