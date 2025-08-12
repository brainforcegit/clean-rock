# airank.so

A Next.js application that helps SEO agencies track AI Search Engine rankings for their client's brands across major AI search platforms.

## Overview

airank.so integrates with DataForSEO's AI Optimization API to provide comprehensive AI search ranking data for brands across multiple AI-powered search engines. This allows SEO agencies to monitor how their clients' brands rank for specific keywords in AI search results, addressing the growing shift where 30-40% of all search activity is moving to AI-driven engines.

### Market Opportunity

The AI search landscape is rapidly evolving with significant business impact:
- **ChatGPT referral traffic increased 123%** between September 2024 and February 2025
- **30-40% of search activity** is shifting to AI-driven engines like ChatGPT, Perplexity, and Claude
- **30,000+ unique domains** now receive referrals from ChatGPT alone
- Traditional SEO agencies need new tools to track and optimize for AI search visibility

## Tech Stack

- **Framework**: Next.js 15+ (App Router)
- **UI Components**: shadcn/ui (fully implemented and configured)
- **Styling**: Tailwind CSS
- **State**: Zustand for client-side state management
- **Backend**: Convex for authentication and data storage
- **Language**: TypeScript
- **External API**: DataForSEO AI Optimization API for ChatGPT, Claude, Gemini, Perplexity ranking data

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

#### DataForSEO AI Optimization API Integration
- **✅ Confirmed AI Platform Support**: ChatGPT, Claude, Gemini, Perplexity
- **LLM Responses API**: Real-time data collection from AI search engines
- **Task Posting & Live Responses**: Automated ranking tracking with historical data
- **Bulk Operations**: Process multiple keywords and brands efficiently across all AI platforms
- **Pay-as-you-go Pricing**: Cost-effective scaling for agency clients

### Competitive Landscape

While specialized AI tracking tools exist (Peec AI, Waikay.io, Rankscale), they often have premium pricing or limited features. airank.so differentiates by:
- **Direct DataForSEO Integration**: Leveraging proven API infrastructure
- **Agency-focused Design**: Built specifically for SEO agencies managing multiple clients
- **Clean, Scalable Architecture**: Next.js + Convex for rapid feature development
- **Transparent Implementation**: Open approach vs. black-box monitoring tools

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