# Claude Development Guide

## Core Rules
- **NEVER push to main** unless explicitly instructed
- **Always run typecheck** before creating PRs (`npm run typecheck`)
- **Start from latest main** for all new branches
- **Use generated service functions** for all API calls
- **No custom types** - use backend-provided types only
- **Exception**: Skip typecheck for simple UI changes (text, spacing, styling only)

## Git Workflow
- **NEVER include tsconfig.tsbuildinfo** in commits - auto-generated file
- **Git Authorship**: Always ensure commits are attributed to human developers, never AI assistants
  - Set proper git config: `git config user.name "Your Name"` and `git config user.email "your.email@domain.com"`
  - Human developers should be credited for their work, not AI tools
  - Use `git commit --amend --reset-author` to fix incorrect authorship if needed
- Check git status before commits to avoid build artifacts
- Always rebase on latest main before creating PRs
- Create focused PRs that merge quickly
- Use GitHub tokens directly in Docker: `git push https://TOKEN@github.com/owner/repo.git branch`
- Force push updates with: `git push --force-with-lease origin branch-name`

## Frontend Architecture
- **Next.js App Router** with TailwindCSS and ShadCN components
- **Route Structure**: `components/`, `logic/`, `store/`, `page.tsx`
- **State Management**: Prefer global state (Zustand) over local useState
- **API Integration**: Use typed service functions from `/lib/api/generated`
- **Component Patterns**: Separate business logic into custom hooks

## UI Design & Development
- **Component Library**: Use ShadCN components from `components/ui` folder
- **Styling**: Use inline Tailwind CSS, avoid JSX styling
- **Navigation**: Use `<Link>` for routes, `<Button>` for actions - never nest them
- **Layout Shifts**: Prevent with opacity/disabled states vs conditional rendering
- **Dropdown Menus**: Use MoreVertical icon with `align="end"` for consistent right-alignment
- **Action Consolidation**: Group similar actions (Archive, Duplicate, Share) into dropdown menus
- **Icon Buttons**: Use icon-only with hover text via `title` attribute and `h-8 w-8 p-0` styling
- **Column Alignment**: Use consistent width containers (e.g., `w-[100px]`) for proper alignment
- **Button Positioning**: Primary actions in headers, secondary in contextual menus
- **Responsive Design**: Test on both desktop and mobile viewports
- **Event Handling**: Use `e.stopPropagation()` for nested interactive elements
- **Loading States**: Preserve existing spinners and disabled states during UI changes
- **Conditional Rendering**: Use type checks like `item.scanType === 'repeating'` while preserving spacing
- **Debugging**: Use distinctive markers (🔥 emoji) for console.log debugging

## Development Principles
- Derive values from existing state instead of storing redundantly
- Use semantic HTML for navigation and interactions
- Prevent layout shifts with consistent spacing and transitions
- Follow existing patterns and maintain type safety
- Test build locally before submitting PRs
- **Avoid setTimeout** unless necessary - comment why when used
- **Property access**: Verify camelCase vs snake_case between frontend/backend
- **Documentation Research**: Use web search to confirm up to date documentation of any service we may be using when debugging and implementing

## Backend Integration
- Backend code in `/server` folder (dockerized)
- Run `npm run generate:api` after backend model changes
- Use curl for direct API testing
- Never manually create database migrations use django commands instead.
- **Data Flow**: UI Component → Service Function → Backend API → Database
- **Testing**: Use Playwright browser tools for UI testing when requested

## Image Handling
- Store images in organized `public/images/` folders (logo/, icons/, features/, marketing/)
- **ALWAYS use `cf()` wrapper** for local images: `<Image src={cf('/images/logo.png')} />`
- **External images** don't need cf() wrapper
- Use descriptive filenames with hyphens: `hero-banner.jpg`
- Provide meaningful alt text and appropriate dimensions
- **Formats**: JPEG for photos, PNG for graphics, SVG for logos
- Use `priority` prop for above-the-fold images

## TypeScript Guidelines
- **Type array methods**: `items.map((item: Doc<"table">) => ...)` to avoid implicit 'any'
- **Import Doc types**: `import { Doc } from "@/convex/_generated/dataModel"`
- **Common fixes**: Missing imports, use `useAction` not `useMutation` for actions
- Use `@ts-ignore` for Convex circular reference errors when needed
- Always type component props with specific types, never 'any'
- **Run before build**: `npm run typecheck` to catch errors early

## Protected Routes
- **Place protected pages** in `/app/(protected-views)/` folder
- **Add to middleware**: Update `middleware.ts` with new route paths
- **Route config**: Add definition in `/config/routes.ts` with name, path, icon
- **Sidebar integration**: Import routes and add to `/components/app-sidebar.tsx`
- **Sidebar sections**: Dashboard, Track rankings, Boost rankings, Find clients, GBP, Academy, Soon, Extra
- Test authentication in incognito mode



## Database Migrations
- **NEVER manually create** migration files - use Django's `makemigrations`
- **NEVER use DROP TABLE** commands - will permanently destroy production data
- Generate migrations with Docker: `docker exec server-web-1 python manage.py makemigrations`
- Apply with: `docker exec server-web-1 python manage.py migrate`
- Use `--fake` flag only when database already has changes applied

## Convex Best Practices
- Use `query` for client-side React components
- Use `internalQuery` for server-side Convex functions
- Create both internal and public versions for actions called from other actions
- Use `@ts-ignore` for circular reference errors when needed
- Test with `npx convex dev` to catch deployment errors early

## Build Process
- Use `npm run build:safe` in CI/CD for timeout handling
- Enhanced GitHub workflows with proper timeout controls
- Always check for implicit 'any' types in array methods before building

## Feature Documentation
- **Feature README files**: Every route/feature must have its own `README.md` file (e.g., `/app/(protected-views)/(features)/review-booster/README.md`)
- **Content requirements**: Each feature README must include:
  - Feature overview and purpose
  - Backend integration details and API endpoints used
  - Complete workflow explanation (user journey, data flow)
  - Component architecture and key files
  - State management approach for that feature
  - Any external integrations or dependencies
- **When queried about a feature**: Always read the feature's README.md first to understand the current implementation
- **Update on changes**: When making breaking changes or significant modifications to a feature:
  - Update the feature's README.md to reflect changes
  - Document new workflows, API changes, or architectural decisions
  - Explain impact on existing functionality
- **README maintenance**: Keep feature documentation current and accurate - treat it as living documentation that evolves with the codebase





