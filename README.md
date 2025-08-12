# airank.so

A Next.js application that helps SEO agencies track AI Search Engine rankings for their client's brands across major AI search platforms.

## Overview

airank.so integrates with DataForSEO to provide comprehensive AI search ranking data for brands across multiple AI-powered search engines including Perplexity, Gemini, ChatGPT, and other AI search platforms. This allows SEO agencies to monitor how their clients' brands rank for specific keywords in AI search results.

## Tech Stack

- **Framework**: Next.js 15+ (App Router)
- **Styling**: Tailwind CSS
- **State**: Zustand for client-side state management
- **Backend**: Convex for authentication and data storage
- **Language**: TypeScript
- **External API**: DataForSEO for AI search ranking data

## Architecture

Built with Next.js App Router following clean architecture principles:
- **Components**: Reusable UI components
- **Logic**: Custom React hooks for business logic separation  
- **Store**: Zustand global state management
- **Interfaces**: Centralized TypeScript type definitions
- **Providers**: Convex client provider for backend integration

## Current Features

### Authentication System
- **Email-based Access**: Users enter their email to receive a one-time access code
- **Secure Login**: OTP verification sent via email using Resend
- **User Persistence**: User sessions stored and managed via Convex

### Planned Features

#### AI Search Ranking Tracking
- **Multi-platform Support**: Track rankings across Perplexity, Gemini, ChatGPT, and other AI search engines
- **Keyword Monitoring**: Monitor brand performance for specific keywords
- **Client Management**: Manage multiple client brands and campaigns
- **Historical Data**: Track ranking changes over time
- **Reporting**: Generate comprehensive ranking reports for clients

#### DataForSEO Integration
- **Real-time Data**: Access up-to-date AI search ranking information
- **Comprehensive Coverage**: Support for major AI search platforms
- **Bulk Operations**: Process multiple keywords and brands efficiently

## Development

This is a clean Next.js application with Convex backend integration. Each feature will be documented in route-specific README.md files following modular development practices.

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