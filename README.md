# crude.space

A productivity-focused web application featuring a terminal-style interface with AI-powered features to help users focus, concentrate, and get work done efficiently.

## Current State

crude.space is currently a single AI-powered terminal interface with a distinctive retro aesthetic. The application provides an AI assistant through a terminal-style UI with specialized features for productivity and focus enhancement.

## Architecture Overview

Built with Next.js App Router following clean architecture principles:
- **Components**: Reusable UI components with terminal styling
- **Logic**: Custom React hooks for business logic separation  
- **Store**: Zustand global state management
- **Interfaces**: Centralized TypeScript type definitions
- **Providers**: Convex client provider for backend integration

## Tech Stack

- **Framework**: Next.js 15+ (App Router)
- **Styling**: Tailwind CSS with 90s terminal themes
- **State**: Zustand with localStorage persistence
- **AI Integration**: OpenRouter API with streaming support
- **Language**: TypeScript
- **Font**: Geist Mono (built-in Next.js font)
- **Backend**: Convex for user authentication and data storage

## Project Structure

```
app/
├── components/          # Shared UI components
├── logic/              # Custom React hooks  
├── store/              # Global state stores
├── providers/          # Convex client provider
├── utils/              # Utility functions
├── interfaces.tsx      # Type definitions
└── README.md           # Route documentation

convex/
├── auth.ts             # Authentication functions
├── users.ts            # User-related queries
├── schema.ts           # Database schema
└── README.md           # Convex documentation
```

## Current Features

### Authentication System
- **Email-based Access**: Users enter their email to receive a one-time access code
- **Secure Login**: OTP verification sent via email using Resend
- **User Persistence**: User sessions stored in localStorage

### Theme System
- **2 Color Themes**: Amber Phosphor (vintage amber monitor) and Classic Terminal (modern blue)
- **Theme Persistence**: Saves preferences across sessions
- **No Hydration Issues**: Proper SSR support with CSS variables
- **Clean Design**: Simplified terminal aesthetic without distracting effects

### UI/UX
- **Terminal Aesthetic**: Clean, professional terminal interface
- **Fixed Footer**: System status bar with integrated theme selector
- **Real-time Clock**: Shows current time with seconds
- **Responsive Design**: Works across all screen sizes
- **Loading Animation**: ASCII art loading screen with animation effects

### Core Functionality
- **AI Chat Interface**: Real-time streaming responses via OpenRouter
- **Markdown Support**: Rich text formatting for AI responses
- **Command System**: Built-in commands like /clear
- **Persistent Chat History**: Conversations saved locally
- **Auto-scrolling**: Smooth message navigation
- **Multi-line Input**: Textarea that auto-resizes for complex queries

## Development

Each route contains its own README.md documenting specific functionality, data flow, and component architecture. The application follows the principle of separating concerns with dedicated stores, hooks, and components.

## Future Vision

The long-term vision is to expand to four specialized terminal windows for different productivity tasks, each with AI features designed to improve concentration and reduce distractions. The current implementation serves as the foundation for this expanded system.