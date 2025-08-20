# Authentication Feature Documentation

## Overview
The Authentication feature provides secure email/password-based access to trackings.ai using JWT tokens. The system uses a hybrid architecture with BuildFast-core Django backend for authentication and Convex for real-time data.

## Current Implementation (January 2025)

### Architecture Overview
```
User → Auth Page → BuildFast-core Backend → JWT Token → Convex Data
```

### File Structure
```
auth/
├── page.tsx               # Main authentication page
├── layout.tsx            # Auth route protection (RedirectIfAuthenticated)
├── components/
│   ├── AuthForm.tsx      # Combined login/signup form
│   └── AuthHero.tsx      # Marketing content and branding
└── README.md             # This documentation
```

## Authentication Flow

### 1. Signup Flow
```
User enters email/password
         ↓
POST /users/auth/register/ → BuildFast-core Backend
         ↓
Create user in Django database
         ↓
Generate JWT with user ID
         ↓
Return token to frontend
         ↓
Store token in localStorage
         ↓
Store djangoUserId in Zustand
         ↓
Create user in Convex (createUserFromDjango)
         ↓
Hard refresh → Dashboard
         ↓
useCurrentConvexUser() provides real-time data
```

### 2. Login Flow
```
User enters email/password
         ↓
POST /users/auth/login/ → BuildFast-core Backend
         ↓
Validate credentials in Django
         ↓
Generate JWT with user ID
         ↓
Return token to frontend
         ↓
Store token in localStorage
         ↓
Store djangoUserId in Zustand
         ↓
Hard refresh → Dashboard
         ↓
useCurrentConvexUser() provides real-time data
```

### 3. App Load Flow
```
App initializes
         ↓
AuthContext checks localStorage for token
         ↓
If token exists:
  - GET /users/auth/me → BuildFast-core Backend
  - Store djangoUserId in Zustand
  - Set isAuthenticated = true
         ↓
Protected routes check isAuthenticated
         ↓
Components use useCurrentConvexUser() for data
```

## Key Components

### AuthForm.tsx
- **Purpose**: Combined login/signup form with email/password
- **Features**:
  - Toggle between login and signup modes
  - Form validation
  - Error handling with toast notifications
  - Loading states during authentication
  - Uses `useAuth()` hook for authentication logic

### AuthHero.tsx
- **Purpose**: Marketing content and value proposition
- **Content**: 
  - Company branding
  - Key features list
  - Trust signals
  - Benefits for SEO agencies

### layout.tsx
- **Purpose**: Prevents authenticated users from accessing auth pages
- **Implementation**: `RedirectIfAuthenticated` wrapper
- **Behavior**: Redirects logged-in users to dashboard

## Data Management

### Authentication State
```typescript
// Stored in AuthContext
{
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email, password) => Promise<void>;
  signup: (email, password) => Promise<void>;
  logout: () => void;
}
```

### User ID Storage
```typescript
// Stored in Zustand (djangoUserIdStore)
{
  djangoUserId: string | null;
  setDjangoUserId: (id) => void;
  clearDjangoUserId: () => void;
}
```

### Real-time User Data
```typescript
// Access via useCurrentConvexUser() hook
const user = useCurrentConvexUser();
// Returns full user document from Convex with real-time updates
```

## Security Features

### Current Implementation
- **Password Hashing**: bcrypt with salt rounds
- **JWT Tokens**: 24-hour expiration
- **Token Storage**: localStorage (cleared on logout)
- **HTTPS Required**: In production environment
- **Rate Limiting**: On authentication endpoints
- **Input Validation**: Both client and server side

### Route Protection
1. **ProtectedRoute**: Wraps dashboard, redirects to auth if not logged in
2. **RedirectIfAuthenticated**: Wraps auth pages, redirects to dashboard if logged in
3. **UserVerification**: Checks if user exists in Convex, shows error if not

## Error Handling

### Login Errors
- **Invalid credentials**: Shows "Invalid credentials" toast
- **Network error**: Shows error message with retry option
- **No Convex user**: Shows "Account Not Found" page with signup option

### Signup Errors
- **Email exists**: Shows "User already exists" error
- **Validation failed**: Shows specific validation errors
- **Network error**: Shows error message with retry option

## BuildFast-core Backend Integration

### API Endpoints
- `POST /users/auth/register/` - Create new user
- `POST /users/auth/login/` - Authenticate user  
- `GET /users/auth/me` - Get current user profile (protected)

### Backend Configuration
- **Development URL**: `http://localhost:8000` (configurable via `NEXT_PUBLIC_BUILDFAST_API_URL`)
- **Production URL**: `https://buildfastlabs.com`
- **Database**: Django with PostgreSQL
- **Authentication**: JWT tokens with 24-hour expiration

## Testing Authentication

### Manual Testing Steps
1. **Test Signup**:
   - Go to `/auth`
   - Click "Sign up here"
   - Enter email and password
   - Verify redirect to dashboard
   - Check user exists in Convex

2. **Test Login**:
   - Go to `/auth`
   - Enter existing credentials
   - Verify redirect to dashboard
   - Check user data loads

3. **Test Protected Routes**:
   - Try accessing `/dashboard` when logged out
   - Verify redirect to `/auth`
   - Try accessing `/auth` when logged in
   - Verify redirect to `/dashboard`

4. **Test Logout**:
   - Click logout in sidebar
   - Verify redirect to `/auth`
   - Verify token cleared from localStorage

### Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| "Welcome back" but no redirect | Token stored but navigation failed | Hard refresh implemented with `window.location.href` |
| Can access /auth when logged in | Missing route protection | Added `RedirectIfAuthenticated` wrapper |
| "Account not found" after login | User in Django but not Convex | Must signup through our system |
| Login works but dashboard empty | Convex user query failing | Check `djangoUserId` in Zustand |

## Production Deployment

### BuildFast-core Integration
The app integrates directly with BuildFast-core's authentication system:
```javascript
// JWT token structure from BuildFast-core
{
  "tokens": {
    "access": "jwt_token_here",
    "refresh": "refresh_token_here"
  },
  "user": {
    "id": 123,
    "email": "user@example.com",
    "subscription_tier": "pro",
    "subscription_status": "active"
  }
}
```

### Environment Configuration
1. **Development**: Set `NEXT_PUBLIC_BUILDFAST_API_URL=http://localhost:8000`
2. **Production**: Set `NEXT_PUBLIC_BUILDFAST_API_URL=https://buildfastlabs.com`
3. Ensure BuildFast-core backend is running on configured URL
4. No code changes required for environment switching

## Development Guidelines

### Adding Auth Features
1. Use `useAuth()` for authentication actions
2. Use `useCurrentConvexUser()` for user data
3. Never store sensitive data in localStorage (only JWT)
4. Always use hard refresh after auth state changes
5. Maintain consistent error handling patterns

### Security Best Practices
- Never log passwords or tokens
- Always validate input on server side
- Use HTTPS in production
- Implement rate limiting
- Keep JWT expiration reasonable (24h)
- Clear tokens on logout

## Related Documentation
- Root README.md - Overall authentication architecture
- `/app/contexts/AuthContext.tsx` - Authentication context implementation
- `/app/store/djangoUserIdStore.ts` - Zustand store for user ID
- BuildFast-core API documentation - Backend authentication endpoints