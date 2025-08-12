# airank.so App Directory

This is the main Next.js application directory containing all frontend components, pages, and client-side logic.

## Current Structure

- `components/` - Shared UI components
- `providers/` - React context providers (Convex client)
- `interfaces.tsx` - TypeScript type definitions for the application
- `layout.tsx` - Root layout component
- `page.tsx` - Homepage component
- `globals.css` - Global styles

## Key Features

### Authentication
The app uses Convex for backend services including email-based authentication with OTP codes.

### Clean Architecture
Following Next.js App Router best practices with separation of concerns:
- Components for UI
- Providers for context/state management  
- Interfaces for type definitions

## Future Development

As features are added, this directory will expand to include:
- Dashboard pages for ranking data
- Client management interfaces
- Report generation components
- DataForSEO integration components

Each major feature will have its own subdirectory with components, logic hooks, and documentation.