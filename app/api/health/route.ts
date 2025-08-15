import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'Convex-powered Mock Auth API running',
    timestamp: new Date().toISOString(),
    endpoints: {
      register: 'POST /api/auth/register',
      login: 'POST /api/auth/login',
      profile: 'GET /api/auth/profile',
      validateToken: 'POST /api/auth/validate-token',
      testUsers: 'GET /api/auth/users',
      seedUsers: 'POST /api/auth/seed'
    }
  });
}