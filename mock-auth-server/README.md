# Mock Django Auth Server

A complete mock authentication server that emulates Django's user management and JWT authentication for development purposes.

## Features

- User registration and login
- JWT token generation and validation
- SQLite database with user management
- Credit/subscription tracking
- CORS enabled for Next.js integration
- Rate limiting and security headers

## Quick Start

```bash
cd mock-auth-server
npm install
npm run dev
```

Server runs on `http://localhost:8001`

## Test Users

The server creates these test users automatically:

| Email | Password | Tier | Credits |
|-------|----------|------|---------|
| test@example.com | password123 | free | 1,000 |
| pro@example.com | password123 | pro | 10,000 |
| enterprise@example.com | password123 | enterprise | 100,000 |

## API Endpoints

### Public Endpoints

- `GET /health` - Health check
- `GET /auth/users` - List test users
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `POST /auth/validate-token` - Token validation (for Convex)

### Protected Endpoints (require JWT)

- `GET /auth/profile` - Get user profile
- `POST /auth/update-credits` - Update user credits

## Usage Examples

### Register User
```bash
curl -X POST http://localhost:8001/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"new@example.com","password":"password123","first_name":"New","last_name":"User"}'
```

### Login
```bash
curl -X POST http://localhost:8001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### Get Profile (with JWT)
```bash
curl -X GET http://localhost:8001/auth/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## JWT Token Structure

Tokens contain:
```json
{
  "djangoUserId": "1",
  "email": "test@example.com", 
  "subscription_tier": "free",
  "subscription_status": "active"
}
```

## Database Schema

SQLite database (`auth.db`) with users table:
- id (primary key)
- email (unique)
- password_hash
- first_name, last_name
- subscription_tier, subscription_status
- credit tracking fields
- timestamps

## Integration with Convex

The JWT tokens match the expected Django format for seamless Convex integration. The `djangoUserId` field in tokens corresponds to the user ID in your Convex schema.

## Environment Variables

- `PORT` - Server port (default: 8001)
- `JWT_SECRET` - JWT signing secret (default: development key)

## Development Notes

- SQLite database is created automatically
- Test users are seeded on startup
- CORS configured for localhost:3000 and localhost:3001
- Rate limiting: 100 requests per 15 minutes per IP